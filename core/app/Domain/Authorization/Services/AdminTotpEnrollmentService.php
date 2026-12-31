<?php

declare(strict_types=1);

namespace App\Domain\Authorization\Services;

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
 * 未確定 TOTP の登録準備
 *
 * 秘密鍵は要求の暗号化列だけに置く。ログインは完了しない。
 */
final readonly class AdminTotpEnrollmentService
{
    /**
     * @param AdminTotp                   $totp          TOTP と登録 URI
     * @param AdminTotpQr                 $qr            ローカル QR
     * @param AdminEnrollmentEmailService $mail          宛先の一致
     * @param BackendAccessService        $backendAccess 管理画面アクセス
     * @param AdminTwoFactorRequirement   $requirement   二段階認証の要否
     */
    public function __construct(
        private AdminTotp $totp,
        private AdminTotpQr $qr,
        private AdminEnrollmentEmailService $mail,
        private BackendAccessService $backendAccess,
        private AdminTwoFactorRequirement $requirement,
    ) {}

    /**
     * メール確認済みの要求へ秘密鍵と QR を用意する
     *
     * @param  integer|null $challengeId セッション上の要求 ID
     * @param  string       $sessionId   現在のセッション ID
     * @param  string|null  $clientIp    クライアント IP
     */
    public function start(?int $challengeId, string $sessionId, ?string $clientIp): AdminLoginResult
    {
        if (! $this->allowIp($clientIp)) {
            return new AdminLoginResult(AdminLoginOutcome::TooManyAttempts);
        }

        return DB::transaction(function () use ($challengeId, $sessionId): AdminLoginResult {
            $challenge = $this->load($challengeId, $sessionId);
            if (! $challenge instanceof AdminAuthChallenge) {
                return new AdminLoginResult(AdminLoginOutcome::ChallengeNotFound);
            }
            if ($challenge->type !== AdminAuthChallengeType::TotpEnrollment) {
                return new AdminLoginResult(AdminLoginOutcome::Ineligible);
            }

            $user = User::query()->whereKey($challenge->user_id)->lockForUpdate()->first();
            if (
                ! $user instanceof User
                || ! $this->stillEligible($user, $challenge)
                || ! $this->mail->destinationMatches($challenge, $user)
            ) {
                $challenge->forceFill(['consumed_at' => now()])->save();

                return new AdminLoginResult(AdminLoginOutcome::Ineligible);
            }

            $this->replacePreparedSecret($user);
            $secret = $this->totp->generateSecret();
            $expiresAt = now()->addSeconds((int) config('shocotte.admin_two_factor.totp.enrollment_ttl_seconds'));
            $challenge->forceFill([
                'pending_secret' => $secret,
                'expires_at' => $expiresAt,
            ])->save();

            return new AdminLoginResult(
                outcome: AdminLoginOutcome::AdditionalAuthRequired,
                challenge: $this->stateFor($challenge->refresh(), $user, $secret),
            );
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
     * 登録準備の次操作。取得応答には秘密鍵もリカバリーコードも載せない
     *
     * @param  AdminAuthChallenge $challenge 要求
     */
    public function nextStep(AdminAuthChallenge $challenge): string
    {
        $issued = AdminTwoFactorRecoveryCode::query()
            ->where('user_id', $challenge->user_id)
            ->exists();
        if ($issued) {
            return AdminLoginChallengeState::NEXT_ACKNOWLEDGE_ENROLLMENT;
        }

        return $challenge->pending_secret === null
            ? AdminLoginChallengeState::NEXT_START_ENROLLMENT
            : AdminLoginChallengeState::NEXT_CONFIRM_ENROLLMENT;
    }

    /**
     * 秘密鍵を作り直すとき、未確定の資格情報と表示済みコードを消す
     *
     * @param  User $user 対象
     */
    private function replacePreparedSecret(User $user): void
    {
        $confirmed = AdminTwoFactorCredential::query()
            ->where('user_id', $user->id)
            ->whereNotNull('confirmed_at')
            ->exists();
        if ($confirmed) {
            return;
        }

        AdminTwoFactorCredential::query()->where('user_id', $user->id)->delete();
        AdminTwoFactorRecoveryCode::query()->where('user_id', $user->id)->delete();
    }

    /**
     * @param  AdminAuthChallenge $challenge 要求
     * @param  User               $user      対象
     * @param  string             $secret    Base32 の秘密鍵
     */
    private function stateFor(
        AdminAuthChallenge $challenge,
        User $user,
        string $secret,
    ): AdminLoginChallengeState {
        $uri = $this->totp->provisioningUri($secret, (string) config('app.name'), $user->email);

        return new AdminLoginChallengeState(
            id: $challenge->id,
            status: AdminLoginChallengeState::STATUS_ENROLLMENT,
            method: AdminTwoFactorMethod::Totp->value,
            expiresAt: $challenge->expires_at ?? now(),
            resendAvailableAt: null,
            maskedDestination: null,
            next: AdminLoginChallengeState::NEXT_CONFIRM_ENROLLMENT,
            material: new AdminLoginEnrollmentMaterial(
                manualKey: $secret,
                qrSvg: $this->qr->svg($uri),
            ),
        );
    }
}
