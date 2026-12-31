<?php

declare(strict_types=1);

namespace App\Domain\Authorization\Services;

use App\Domain\ActivityLog\Services\ActivityLogWriteService;
use App\Domain\Authorization\Enums\AdminAuthChallengeType;
use App\Models\AdminAuthChallenge;
use App\Models\AdminTwoFactorCredential;
use App\Models\User;

/** 他者リセットの状態、認証失効、単回の復旧コード発行 */
final readonly class AdminTwoFactorResetService
{
    /**
     * @param AdminAuthenticationInvalidator $authentication 全認証の失効
     * @param AdminTwoFactorRequirement      $requirement    認証設定
     * @param AdminAuthCodeMac               $mac            復旧コードのハッシュ
     * @param ActivityLogWriteService        $log            操作履歴
     */
    public function __construct(private AdminAuthenticationInvalidator $authentication, private AdminTwoFactorRequirement $requirement, private AdminAuthCodeMac $mac, private ActivityLogWriteService $log) {}

    /**
     * @param integer $targetId 対象 ID
     */
    public function target(int $targetId): User
    {
        return User::query()->whereKey($targetId)->lockForUpdate()->firstOrFail();
    }

    /**
     * @param User    $target  対象
     * @param boolean $allowed リセット権限
     * @return array<string, mixed>
     */
    public function state(User $target, bool $allowed): array
    {
        $recovery = AdminAuthChallenge::query()->where('user_id', $target->id)->where('type', AdminAuthChallengeType::Recovery)->latest('id')->first();

        return [
            'status' => 'state', 'canReset' => $allowed,
            'canNotify' => $allowed && $recovery !== null,
            'enrolled' => $allowed && AdminTwoFactorCredential::query()->where('user_id', $target->id)->whereNotNull('confirmed_at')->exists(),
            'recoveryExpiresAt' => $allowed && $recovery?->consumed_at === null ? $recovery?->expires_at?->toIso8601String() : null,
        ];
    }

    /**
     * 停止状態は変更せず、秘密鍵と旧コードを失効して新しい復旧コードを発行する
     *
     * @param User               $target   対象
     * @param User               $actor    操作者
     * @param AdminAuthChallenge $proof    再認証済み要求
     * @param string             $reason   リセット理由
     * @param string|null        $clientIp 接続元
     * @return array<string, mixed>
     */
    public function reset(User $target, User $actor, AdminAuthChallenge $proof, string $reason, ?string $clientIp): array
    {
        $target = $this->authentication->invalidate($target, true);
        $plain = bin2hex(random_bytes(32));
        $expiresAt = now()->addSeconds((int) config('shocotte.admin_two_factor.superuser_recovery_ttl_seconds'));
        AdminAuthChallenge::query()->create([
            'user_id' => $target->id, 'type' => AdminAuthChallengeType::Recovery,
            'admin_auth_version' => $target->admin_auth_version, 'settings_version' => $this->requirement->settingsVersion(),
            'credentials_fingerprint' => hash('sha256', (string) $target->getAuthPassword()),
            'destination_hash' => hash('sha256', mb_strtolower(trim($target->email))),
            'recovery_code_hash' => $this->mac->hashHighEntropyCode($plain), 'expires_at' => $expiresAt,
        ]);
        $proof->forceFill(['consumed_at' => now()])->save();
        $this->log->log('admin.two_factor.reset', $target, ['reason' => $reason, 'method' => $this->requirement->method()->value], $actor->id, $clientIp);

        return ['status' => 'reset', 'canReset' => true, 'recoveryCode' => $plain, 'recoveryExpiresAt' => $expiresAt->toIso8601String(), 'canNotify' => true];
    }

    /**
     * @param User        $target   対象
     * @param User        $actor    操作者
     * @param string|null $clientIp 接続元
     */
    public function recordNotification(User $target, User $actor, ?string $clientIp): bool
    {
        if (! AdminAuthChallenge::query()->where('user_id', $target->id)->where('type', AdminAuthChallengeType::Recovery)->exists()) {
            return false;
        }
        $this->log->log('admin.two_factor.reset_notice_resent', $target, [], $actor->id, $clientIp);

        return true;
    }
}
