<?php

declare(strict_types=1);

namespace App\Domain\Authorization\Services;

use App\Domain\ActivityLog\Services\ActivityLogWriteService;
use App\Domain\Authorization\Dto\AdminLoginChallengeState;
use App\Domain\Authorization\Dto\AdminLoginResult;
use App\Domain\Authorization\Enums\AdminAuthChallengeType;
use App\Domain\Authorization\Enums\AdminLoginOutcome;
use App\Domain\Authorization\Enums\AdminTwoFactorMethod;
use App\Models\AdminAuthChallenge;
use App\Models\User;
use Illuminate\Cache\RateLimiter;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;

/**
 * 登録メールのコード確認と再送
 *
 * 一致しても guard は開始しない。確認後の要求は TOTP 登録開始待ちにする。
 */
final readonly class AdminEnrollmentEmailVerifier
{
    /**
     * @param AdminAuthCodeMac            $codeMac          メールコードの HMAC
     * @param ActivityLogWriteService     $activityLogWrite 操作履歴
     * @param BackendAccessService        $backendAccess    管理画面アクセス
     * @param AdminTwoFactorRequirement   $requirement      二段階認証の要否
     * @param AdminEnrollmentEmailService $mail             登録メール送信
     */
    public function __construct(
        private AdminAuthCodeMac $codeMac,
        private ActivityLogWriteService $activityLogWrite,
        private BackendAccessService $backendAccess,
        private AdminTwoFactorRequirement $requirement,
        private AdminEnrollmentEmailService $mail,
    ) {}

    /**
     * @param  integer|null $challengeId セッション上の要求 ID
     * @param  string       $sessionId   現在のセッション ID
     * @param  string|null  $clientIp    クライアント IP
     */
    public function resend(?int $challengeId, string $sessionId, ?string $clientIp): AdminLoginResult
    {
        if (! $this->allowIp($clientIp)) {
            return new AdminLoginResult(AdminLoginOutcome::TooManyAttempts);
        }

        $challenge = $this->loadOpen($challengeId, $sessionId, false);
        if (! $challenge instanceof AdminAuthChallenge) {
            return new AdminLoginResult(AdminLoginOutcome::ChallengeNotFound);
        }
        if ($challenge->type !== AdminAuthChallengeType::EnrollmentEmail) {
            return new AdminLoginResult(AdminLoginOutcome::ResendUnavailable);
        }

        $user = User::query()->whereKey($challenge->user_id)->first();
        if (! $user instanceof User || ! $this->stillEligible($user, $challenge)) {
            $challenge->forceFill(['consumed_at' => now()])->save();

            return new AdminLoginResult(AdminLoginOutcome::Ineligible);
        }
        if (! $this->mail->destinationMatches($challenge, $user)) {
            $challenge->forceFill(['consumed_at' => now()])->save();

            return new AdminLoginResult(AdminLoginOutcome::Ineligible);
        }

        $blocked = $this->mail->replaceCode($challenge, $user);
        if ($blocked !== null) {
            return new AdminLoginResult($blocked);
        }

        return new AdminLoginResult(
            outcome: AdminLoginOutcome::AdditionalAuthRequired,
            challenge: $this->stateFor($challenge->refresh(), $user),
        );
    }

    /**
     * 登録メールのコードを確認する。ログインは完了しない
     *
     * @param  integer|null $challengeId セッション上の要求 ID
     * @param  string       $sessionId   現在のセッション ID
     * @param  string       $code        入力コード。先頭ゼロは残す
     * @param  string|null  $clientIp    クライアント IP
     */
    public function verify(
        ?int $challengeId,
        string $sessionId,
        string $code,
        ?string $clientIp,
    ): AdminLoginResult {
        if (! $this->allowIp($clientIp)) {
            return new AdminLoginResult(AdminLoginOutcome::TooManyAttempts);
        }

        return DB::transaction(
            fn (): AdminLoginResult => $this->accept($challengeId, $sessionId, $code, $clientIp),
        );
    }

    /**
     * @param  integer|null $challengeId 要求 ID
     * @param  string       $sessionId   セッション ID
     * @param  string       $code        入力コード
     * @param  string|null  $clientIp    クライアント IP
     */
    private function accept(
        ?int $challengeId,
        string $sessionId,
        string $code,
        ?string $clientIp,
    ): AdminLoginResult {
        $challenge = $this->loadOpen($challengeId, $sessionId, true);
        if (! $challenge instanceof AdminAuthChallenge) {
            return new AdminLoginResult(AdminLoginOutcome::ChallengeNotFound);
        }

        $user = User::query()->whereKey($challenge->user_id)->lockForUpdate()->first();
        if (
            ! $user instanceof User
            || $challenge->type !== AdminAuthChallengeType::EnrollmentEmail
            || ! $this->stillEligible($user, $challenge)
        ) {
            $challenge->forceFill(['consumed_at' => now()])->save();

            return new AdminLoginResult(AdminLoginOutcome::Ineligible);
        }
        if (! $this->mail->destinationMatches($challenge, $user)) {
            $challenge->forceFill(['consumed_at' => now()])->save();

            return new AdminLoginResult(AdminLoginOutcome::Ineligible);
        }

        $limiter = new RateLimiter(Cache::store('database'));
        $userKey = 'admin-login-verify-user:'.$user->id;
        if ($limiter->tooManyAttempts($userKey, (int) config('shocotte.admin_two_factor.user_failure_limit'))) {
            return new AdminLoginResult(AdminLoginOutcome::TooManyAttempts);
        }
        if (! $this->codeMatches($challenge, $code)) {
            $attempts = $challenge->failed_attempts + 1;
            $limit = (int) config('shocotte.admin_two_factor.email.max_failures');
            $challenge->forceFill([
                'failed_attempts' => $attempts,
                'consumed_at' => $attempts >= $limit ? now() : null,
            ])->save();
            $limiter->hit($userKey, (int) config('shocotte.admin_two_factor.user_failure_decay_seconds'));
            $this->activityLogWrite->log(
                'admin.two_factor.verification_failed',
                $user,
                ['invalidated' => $attempts >= $limit],
                actorId: $user->id,
                clientIp: $clientIp,
            );

            return new AdminLoginResult(AdminLoginOutcome::InvalidCode);
        }

        $challenge->forceFill([
            'type' => AdminAuthChallengeType::TotpEnrollment,
            'code_hmac' => null,
            'hmac_key_id' => null,
        ])->save();
        $this->activityLogWrite->log(
            'admin.two_factor.enrollment_email_verified',
            $user,
            ['method' => AdminTwoFactorMethod::Totp->value],
            actorId: $user->id,
            clientIp: $clientIp,
        );

        return new AdminLoginResult(
            outcome: AdminLoginOutcome::AdditionalAuthRequired,
            challenge: $this->stateFor($challenge->refresh(), $user),
        );
    }

    /**
     * @param  integer|null $challengeId 要求 ID
     * @param  string       $sessionId   セッション ID
     * @param  boolean      $lock        行ロックするか
     */
    private function loadOpen(?int $challengeId, string $sessionId, bool $lock): ?AdminAuthChallenge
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
     * @param  string             $code      入力コード
     */
    private function codeMatches(AdminAuthChallenge $challenge, string $code): bool
    {
        $sentAt = $challenge->last_sent_at;
        $ttl = (int) config('shocotte.admin_two_factor.email.code_ttl_seconds');
        if (! $sentAt instanceof Carbon || ! $sentAt->greaterThan(now()->subSeconds($ttl))) {
            return false;
        }
        if (! is_string($challenge->code_hmac) || $challenge->code_hmac === '') {
            return false;
        }

        return $this->codeMac->matches((string) $challenge->id, $code, $challenge->code_hmac);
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
     * @param  AdminAuthChallenge $challenge 要求
     * @param  User               $user      対象
     */
    private function stateFor(AdminAuthChallenge $challenge, User $user): AdminLoginChallengeState
    {
        $waitingForEmail = $challenge->type === AdminAuthChallengeType::EnrollmentEmail;
        $masked = null;
        if ($waitingForEmail) {
            $parts = explode('@', $user->email, 2);
            $masked = count($parts) === 2 && $parts[0] !== '' && $parts[1] !== ''
                ? mb_substr($parts[0], 0, 1).'***@'.$parts[1]
                : '***';
        }
        $resendAt = null;
        if ($waitingForEmail && $challenge->last_sent_at instanceof Carbon) {
            $resendAt = $challenge->last_sent_at->copy()->addSeconds(
                (int) config('shocotte.admin_two_factor.email.resend_interval_seconds'),
            );
        }

        return new AdminLoginChallengeState(
            id: $challenge->id,
            status: AdminLoginChallengeState::STATUS_ENROLLMENT,
            method: AdminTwoFactorMethod::Totp->value,
            expiresAt: $challenge->expires_at ?? now(),
            resendAvailableAt: $resendAt,
            maskedDestination: $masked,
            next: $waitingForEmail
                ? AdminLoginChallengeState::NEXT_VERIFY_EMAIL
                : AdminLoginChallengeState::NEXT_START_ENROLLMENT,
        );
    }
}
