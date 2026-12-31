<?php

declare(strict_types=1);

namespace App\Domain\Authorization\Services;

use App\Domain\ActivityLog\Services\ActivityLogWriteService;
use App\Domain\Authorization\Dto\AdminLoginChallengeState;
use App\Domain\Authorization\Dto\AdminLoginEnrollmentMaterial;
use App\Domain\Authorization\Dto\AdminLoginResult;
use App\Domain\Authorization\Enums\AdminAuthChallengeType;
use App\Domain\Authorization\Enums\AdminLoginOutcome;
use App\Domain\Authorization\Enums\AdminTwoFactorMethod;
use App\Models\AdminAuthChallenge;
use App\Models\AdminTwoFactorCredential;
use App\Models\AdminTwoFactorRecoveryCode;
use App\Models\User;
use Illuminate\Cache\RateLimiter;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;

/**
 * 準備中の TOTP を確認し、リカバリーコードを一度だけ出す
 *
 * 資格情報の確認日時は空のままにし、ログインは完了しない。
 */
final readonly class AdminTotpEnrollmentConfirmService
{
    /**
     * @param AdminTotp                   $totp             TOTP 検証
     * @param AdminAuthCodeMac            $codeMac          リカバリーコードのハッシュ
     * @param AdminEnrollmentEmailService $mail             宛先の一致
     * @param BackendAccessService        $backendAccess    管理画面アクセス
     * @param AdminTwoFactorRequirement   $requirement      二段階認証の要否
     * @param ActivityLogWriteService     $activityLogWrite 操作履歴
     */
    public function __construct(
        private AdminTotp $totp,
        private AdminAuthCodeMac $codeMac,
        private AdminEnrollmentEmailService $mail,
        private BackendAccessService $backendAccess,
        private AdminTwoFactorRequirement $requirement,
        private ActivityLogWriteService $activityLogWrite,
    ) {}

    /**
     * 準備中の秘密鍵とコードが一致したときだけコードを発行する
     *
     * @param  integer|null $challengeId セッション上の要求 ID
     * @param  string       $sessionId   現在のセッション ID
     * @param  string       $code        入力コード。先頭ゼロは残す
     * @param  string|null  $clientIp    クライアント IP
     */
    public function confirm(
        ?int $challengeId,
        string $sessionId,
        string $code,
        ?string $clientIp,
    ): AdminLoginResult {
        if (! $this->allowIp($clientIp)) {
            return new AdminLoginResult(AdminLoginOutcome::TooManyAttempts);
        }

        return DB::transaction(function () use ($challengeId, $sessionId, $code, $clientIp): AdminLoginResult {
            $challenge = $this->load($challengeId, $sessionId);
            if (! $challenge instanceof AdminAuthChallenge) {
                return new AdminLoginResult(AdminLoginOutcome::ChallengeNotFound);
            }
            if (! $this->awaitingCode($challenge)) {
                return new AdminLoginResult(AdminLoginOutcome::Ineligible);
            }
            $user = $this->activeUser($challenge);
            if ($user instanceof AdminLoginResult) {
                return $user;
            }
            $limiter = new RateLimiter(Cache::store('database'));
            if ($limiter->tooManyAttempts(
                'admin-login-verify-user:'.$user->id,
                (int) config('shocotte.admin_two_factor.user_failure_limit'),
            )) {
                return new AdminLoginResult(AdminLoginOutcome::TooManyAttempts);
            }
            $secret = $challenge->pending_secret;
            $step = is_string($secret)
                ? $this->totp->matchingStep($secret, $code, now()->getTimestamp(), null)
                : null;
            if ($step === null) {
                return $this->reject($challenge, $user, $clientIp);
            }

            return $this->issue($challenge, $user, $secret, $step);
        });
    }

    /**
     * @param  string|null $clientIp クライアント IP
     */
    private function allowIp(?string $clientIp): bool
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
     * このセッションの未使用の要求
     *
     * @param  integer|null $challengeId 要求 ID
     * @param  string       $sessionId   セッション ID
     */
    private function load(?int $challengeId, string $sessionId): ?AdminAuthChallenge
    {
        if ($challengeId === null || $sessionId === '') {
            return null;
        }

        return AdminAuthChallenge::query()
            ->whereKey($challengeId)
            ->where('session_id', $sessionId)
            ->whereNull('consumed_at')
            ->where('expires_at', '>', now())
            ->lockForUpdate()
            ->first();
    }

    /**
     * 秘密鍵の確認を待っている要求か。コード発行済みは対象外
     *
     * @param  AdminAuthChallenge $challenge 要求
     */
    private function awaitingCode(AdminAuthChallenge $challenge): bool
    {
        return $challenge->type === AdminAuthChallengeType::TotpEnrollment
            && is_string($challenge->pending_secret)
            && $challenge->pending_secret !== ''
            && ! AdminTwoFactorRecoveryCode::query()->where('user_id', $challenge->user_id)->exists();
    }

    /**
     * 資格を失っていれば要求を消費して拒否する
     *
     * @param  AdminAuthChallenge $challenge 要求
     */
    private function activeUser(AdminAuthChallenge $challenge): User|AdminLoginResult
    {
        $user = User::query()->whereKey($challenge->user_id)->lockForUpdate()->first();
        if (
            $user instanceof User
            && $this->stillEligible($user, $challenge)
            && $this->mail->destinationMatches($challenge, $user)
        ) {
            return $user;
        }
        $challenge->forceFill(['consumed_at' => now()])->save();

        return new AdminLoginResult(AdminLoginOutcome::Ineligible);
    }

    /**
     * @param  User               $user      対象
     * @param  AdminAuthChallenge $challenge 要求
     */
    private function stillEligible(User $user, AdminAuthChallenge $challenge): bool
    {
        if ($user->isLoginDisabled() || ! $this->backendAccess->allows($user)) {
            return false;
        }
        if (! $this->requirement->enabled() || $this->requirement->method() !== AdminTwoFactorMethod::Totp) {
            return false;
        }
        if (
            $user->admin_auth_version !== $challenge->admin_auth_version
            || $this->requirement->settingsVersion() !== $challenge->settings_version
        ) {
            return false;
        }

        $passwordHash = $user->getAuthPassword();

        return is_string($passwordHash)
            && is_string($challenge->credentials_fingerprint)
            && hash_equals(hash('sha256', $passwordHash), $challenge->credentials_fingerprint);
    }

    /**
     * @param  AdminAuthChallenge $challenge 要求
     * @param  User               $user      対象
     * @param  string|null        $clientIp  クライアント IP
     */
    private function reject(AdminAuthChallenge $challenge, User $user, ?string $clientIp): AdminLoginResult
    {
        $attempts = $challenge->failed_attempts + 1;
        $limit = (int) config('shocotte.admin_two_factor.email.max_failures');
        $challenge->forceFill([
            'failed_attempts' => $attempts,
            'consumed_at' => $attempts >= $limit ? now() : null,
        ])->save();
        (new RateLimiter(Cache::store('database')))->hit(
            'admin-login-verify-user:'.$user->id,
            (int) config('shocotte.admin_two_factor.user_failure_decay_seconds'),
        );
        $this->activityLogWrite->log(
            'admin.two_factor.verification_failed',
            $user,
            ['invalidated' => $attempts >= $limit],
            actorId: $user->id,
            clientIp: $clientIp,
        );

        return new AdminLoginResult(AdminLoginOutcome::InvalidCode);
    }

    /**
     * 未確定の資格情報とハッシュだけを残し、平文は応答へ一度だけ載せる
     *
     * @param  AdminAuthChallenge $challenge 要求
     * @param  User               $user      対象
     * @param  string             $secret    Base32 の秘密鍵
     * @param  integer            $step      受理した時刻ステップ
     */
    private function issue(
        AdminAuthChallenge $challenge,
        User $user,
        string $secret,
        int $step,
    ): AdminLoginResult {
        AdminTwoFactorCredential::query()->create([
            'user_id' => $user->id,
            'secret' => $secret,
            'confirmed_at' => null,
            'last_used_step' => $step,
        ]);
        $codes = [];
        $count = max(1, (int) config('shocotte.admin_two_factor.recovery_code_count'));
        for ($index = 0; $index < $count; $index++) {
            $plain = bin2hex(random_bytes(16));
            $codes[] = $plain;
            AdminTwoFactorRecoveryCode::query()->create([
                'user_id' => $user->id,
                'code_hash' => $this->codeMac->hashHighEntropyCode($plain),
            ]);
        }

        return new AdminLoginResult(
            outcome: AdminLoginOutcome::AdditionalAuthRequired,
            challenge: new AdminLoginChallengeState(
                id: $challenge->id,
                status: AdminLoginChallengeState::STATUS_ENROLLMENT,
                method: AdminTwoFactorMethod::Totp->value,
                expiresAt: $challenge->expires_at ?? now(),
                resendAvailableAt: null,
                maskedDestination: null,
                next: AdminLoginChallengeState::NEXT_ACKNOWLEDGE_ENROLLMENT,
                material: new AdminLoginEnrollmentMaterial(recoveryCodes: $codes),
            ),
        );
    }
}
