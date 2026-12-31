<?php

declare(strict_types=1);

namespace App\Domain\Authorization\Services;

use App\Domain\Authorization\Enums\AdminAuthChallengeType;
use App\Domain\Authorization\Enums\AdminTwoFactorMethod;
use App\Models\AdminAuthChallenge;
use App\Models\AdminTwoFactorCredential;
use App\Models\AdminTwoFactorRecoveryCode;
use App\Models\User;
use Illuminate\Cache\RateLimiter;
use Illuminate\Support\Facades\Cache;

/**
 * メール方式の要求が、まだ同じ本人のものか
 */
final readonly class AdminLoginEmailGuard
{
    /**
     * @param AdminTwoFactorRequirement  $requirement   二段階認証の要否
     * @param BackendAccessService       $backendAccess 管理画面アクセス
     * @param AdminAuthCodeMac           $codeMac       リカバリーコードのハッシュ
     * @param AdminRecoveryCodeGenerator $codes         コード生成
     */
    public function __construct(
        private AdminTwoFactorRequirement $requirement,
        private BackendAccessService $backendAccess,
        private AdminAuthCodeMac $codeMac,
        private AdminRecoveryCodeGenerator $codes,
    ) {}

    /**
     * @param  string|null $clientIp クライアント IP
     */
    public function allowIp(?string $clientIp): bool
    {
        $limiter = new RateLimiter(Cache::store('database'));
        $key = 'admin-login-verify-ip:'.($clientIp ?: 'unknown');
        if ($limiter->tooManyAttempts($key, (int) config('shocotte.admin_two_factor.verify_attempts_per_ip'))) {
            return false;
        }
        $limiter->hit($key, (int) config('shocotte.admin_two_factor.verify_attempts_per_ip_decay_seconds'));

        return true;
    }

    /**
     * @param  integer|null $challengeId 要求 ID
     * @param  string       $sessionId   セッション ID
     * @param  boolean      $lock        行ロックするか
     */
    public function openRow(?int $challengeId, string $sessionId, bool $lock): ?AdminAuthChallenge
    {
        if ($challengeId === null || $sessionId === '') {
            return null;
        }
        $query = AdminAuthChallenge::query()
            ->whereKey($challengeId)
            ->where('session_id', $sessionId)
            ->whereNull('consumed_at')
            ->where('expires_at', '>', now());
        if ($lock) {
            $query->lockForUpdate();
        }

        return $query->first();
    }

    /**
     * @param  User               $user      対象
     * @param  AdminAuthChallenge $challenge 要求
     */
    public function stillEligible(User $user, AdminAuthChallenge $challenge): bool
    {
        if ($user->isLoginDisabled() || ! $this->backendAccess->allows($user)) {
            return false;
        }
        if (! $this->requirement->enabled() || $this->requirement->method() !== AdminTwoFactorMethod::Email) {
            return false;
        }
        if (
            $user->admin_auth_version !== $challenge->admin_auth_version
            || $this->requirement->settingsVersion() !== $challenge->settings_version
        ) {
            return false;
        }

        return $this->identityMatches($user, $challenge);
    }

    /**
     * @param  User               $user      対象
     * @param  AdminAuthChallenge $challenge 要求
     */
    private function identityMatches(User $user, AdminAuthChallenge $challenge): bool
    {
        $stored = $challenge->destination_hash;
        if (
            is_string($stored)
            && $stored !== ''
            && ! hash_equals($stored, hash('sha256', mb_strtolower(trim($user->email))))
        ) {
            return false;
        }
        $passwordHash = $user->getAuthPassword();

        return is_string($passwordHash)
            && is_string($challenge->credentials_fingerprint)
            && hash_equals(hash('sha256', $passwordHash), $challenge->credentials_fingerprint);
    }

    /**
     * @param  User   $user 対象
     * @param  string $code 入力コード
     */
    public function matchingRecovery(User $user, string $code): ?AdminTwoFactorRecoveryCode
    {
        $hash = $this->codeMac->hashHighEntropyCode($code);
        $matched = null;
        foreach (AdminTwoFactorRecoveryCode::query()->where('user_id', $user->id)->whereNull('used_at')->lockForUpdate()->get() as $row) {
            if (strlen($row->code_hash) === strlen($hash) && hash_equals($row->code_hash, $hash)) {
                $matched = $row;
            }
        }

        return $matched;
    }

    /**
     * @param  User $user 対象
     * @return list<string>
     */
    public function issueCodes(User $user): array
    {
        $codes = $this->codes->generate();
        foreach ($codes as $plain) {
            AdminTwoFactorRecoveryCode::query()->create([
                'user_id' => $user->id,
                'code_hash' => $this->codeMac->hashHighEntropyCode($plain),
            ]);
        }

        return $codes;
    }

    /**
     * リカバリーコードを出したが、まだ保存確認していない
     *
     * @param  AdminAuthChallenge $challenge 要求
     */
    public function awaitingAcknowledge(AdminAuthChallenge $challenge): bool
    {
        if ($challenge->type !== AdminAuthChallengeType::Login || $this->requirement->method() !== AdminTwoFactorMethod::Email) {
            return false;
        }
        $user = $challenge->relationLoaded('user') ? $challenge->user : User::query()->find($challenge->user_id);
        if (! $user instanceof User || $this->setupFinished($user)) {
            return false;
        }

        return AdminTwoFactorRecoveryCode::query()->where('user_id', $user->id)->exists();
    }

    /**
     * 保存確認が済んだ、または別方式の資格情報がある
     *
     * @param  User $user 対象
     */
    public function setupFinished(User $user): bool
    {
        $context = $user->admin_session_auth_context;
        if (is_string($context) && $context !== '') {
            return true;
        }

        return AdminTwoFactorCredential::query()
            ->where('user_id', $user->id)
            ->whereNotNull('confirmed_at')
            ->exists();
    }
}
