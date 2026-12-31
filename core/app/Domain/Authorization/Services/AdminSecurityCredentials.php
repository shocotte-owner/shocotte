<?php

declare(strict_types=1);

namespace App\Domain\Authorization\Services;

use App\Domain\ActivityLog\Services\ActivityLogWriteService;
use App\Domain\Authorization\Dto\AdminSessionAuthProof;
use App\Models\AdminAuthChallenge;
use App\Models\AdminTwoFactorCredential;
use App\Models\AdminTwoFactorRecoveryCode;
use App\Models\User;
use Illuminate\Support\Str;

/** 本人の認証情報を確定し、以前の要求・セッションを失効する */
final readonly class AdminSecurityCredentials
{
    /**
     * @param AdminRecoveryCodeGenerator $codes       コード生成
     * @param AdminAuthCodeMac           $mac         コードハッシュ
     * @param AdminSingleSessionService  $sessions    管理セッション
     * @param AdminTwoFactorRequirement  $requirement 認証条件
     * @param ActivityLogWriteService    $log         操作履歴
     */
    public function __construct(private AdminRecoveryCodeGenerator $codes, private AdminAuthCodeMac $mac, private AdminSingleSessionService $sessions, private AdminTwoFactorRequirement $requirement, private ActivityLogWriteService $log) {}

    /**
     * @param User               $actor     本人
     * @param AdminAuthChallenge $challenge 検証済み秘密鍵
     * @param list<string>       $hashes    コードハッシュ
     * @param integer            $step      確認済み時刻ステップ
     * @param string|null        $clientIp  接続元
     * @return array<string, mixed>
     */
    public function enroll(User $actor, AdminAuthChallenge $challenge, array $hashes, int $step, ?string $clientIp): array
    {
        AdminTwoFactorCredential::query()->updateOrCreate(['user_id' => $actor->id], ['secret' => $challenge->pending_secret, 'confirmed_at' => now(), 'last_used_step' => $step]);
        $this->replaceCodes($actor, $hashes);
        $this->rotate($actor);
        $this->log->log('admin.two_factor.enrolled', $actor, ['operation' => 'security', 'method' => 'totp'], $actor->id, $clientIp);

        return ['status' => 'completed', 'notice' => 'enrolled'];
    }

    /**
     * @param User        $actor    本人
     * @param string|null $clientIp 接続元
     * @return array<string, mixed>
     */
    public function regenerate(User $actor, ?string $clientIp): array
    {
        $codes = $this->codes->generate();
        $this->replaceCodes($actor, array_map($this->mac->hashHighEntropyCode(...), $codes));
        $this->rotate($actor);
        $this->log->log('admin.two_factor.recovery_codes_regenerated', $actor, ['method' => $this->requirement->method()->value], $actor->id, $clientIp);

        return ['status' => 'recoveryCodes', 'recoveryCodes' => $codes, 'notice' => 'regenerated'];
    }

    /**
     * @param User         $actor  本人
     * @param list<string> $hashes コードハッシュ
     */
    private function replaceCodes(User $actor, array $hashes): void
    {
        AdminTwoFactorRecoveryCode::query()->where('user_id', $actor->id)->delete();
        foreach ($hashes as $hash) {
            AdminTwoFactorRecoveryCode::query()->create(['user_id' => $actor->id, 'code_hash' => $hash]);
        }
    }

    /**
     * 本人のブラウザーを維持し、旧認証世代・remember・未完了要求を失効する
     *
     * @param User $actor 本人
     */
    private function rotate(User $actor): void
    {
        $actor->forceFill(['admin_auth_version' => $actor->admin_auth_version + 1, 'remember_token' => Str::random(60)])->save();
        $key = $this->sessions->issueKey($actor);
        AdminAuthChallenge::query()->where('user_id', $actor->id)->whereNull('consumed_at')->update(['consumed_at' => now(), 'pending_secret' => null, 'code_hmac' => null]);
        $condition = $this->requirement->expectedCondition($actor);
        $actor->forceFill(['admin_session_auth_context' => $condition->value])->save();
        session()->put('admin.session_key', $key);
        session()->put(AdminSessionAuthProof::SESSION_KEY, (new AdminSessionAuthProof($actor->id, $actor->admin_auth_version, $this->requirement->settingsVersion(), $condition, now()))->toSession());
        session()->forget([AdminSecurityReauthentication::SESSION_KEY, AdminSecurityEnrollment::PENDING_KEY, AdminSecurityEnrollment::SESSION_KEY]);
    }
}
