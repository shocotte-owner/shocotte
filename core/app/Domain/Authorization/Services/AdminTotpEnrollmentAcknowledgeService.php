<?php

declare(strict_types=1);

namespace App\Domain\Authorization\Services;

use App\Domain\ActivityLog\Services\ActivityLogWriteService;
use App\Domain\Authorization\Dto\AdminLoginChallengeState;
use App\Domain\Authorization\Dto\AdminLoginResult;
use App\Domain\Authorization\Dto\AdminSessionAuthProof;
use App\Domain\Authorization\Enums\AdminAuthChallengeType;
use App\Domain\Authorization\Enums\AdminLoginOutcome;
use App\Domain\Authorization\Enums\AdminSessionAuthCondition;
use App\Domain\Authorization\Enums\AdminTwoFactorMethod;
use App\Models\AdminAuthChallenge;
use App\Models\AdminTwoFactorCredential;
use App\Models\AdminTwoFactorRecoveryCode;
use App\Models\User;
use App\Notifications\AdminTwoFactorEnrolledNotification;
use Illuminate\Cache\RateLimiter;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Throwable;

/**
 * リカバリーコードの保存確認後に TOTP 登録とログインを完成する
 *
 * 確認前は有効キーも remember も発行しない。
 */
final readonly class AdminTotpEnrollmentAcknowledgeService
{
    /**
     * @param WebAuthenticationService        $webAuthentication Web 認証
     * @param AdminSingleSessionService       $singleSession     有効キー
     * @param AuthenticatedUserResolveService $resolveUser       認証ユーザー状態
     * @param AdminEnrollmentEmailService     $mail              宛先の一致
     * @param BackendAccessService            $backendAccess     管理画面アクセス
     * @param AdminTwoFactorRequirement       $requirement       二段階認証の要否
     * @param ActivityLogWriteService         $activityLogWrite  操作履歴
     */
    public function __construct(
        private WebAuthenticationService $webAuthentication,
        private AdminSingleSessionService $singleSession,
        private AuthenticatedUserResolveService $resolveUser,
        private AdminEnrollmentEmailService $mail,
        private BackendAccessService $backendAccess,
        private AdminTwoFactorRequirement $requirement,
        private ActivityLogWriteService $activityLogWrite,
    ) {}

    /**
     * 保存確認済みの要求だけログインを完成する
     *
     * @param  integer|null $challengeId   セッション上の要求 ID
     * @param  string       $sessionId     現在のセッション ID
     * @param  string|null  $clientIp      クライアント IP
     * @param  string|null  $visitorLocale 訪問者 locale
     */
    public function acknowledge(
        ?int $challengeId,
        string $sessionId,
        ?string $clientIp,
        ?string $visitorLocale = null,
    ): AdminLoginResult {
        if (! $this->allowIp($clientIp)) {
            return new AdminLoginResult(AdminLoginOutcome::TooManyAttempts);
        }

        $result = DB::transaction(function () use ($challengeId, $sessionId, $clientIp, $visitorLocale): AdminLoginResult {
            $challenge = $this->open($challengeId, $sessionId);
            if ($challenge instanceof AdminLoginResult) {
                return $challenge;
            }
            $user = $this->activeUser($challenge);
            if ($user instanceof AdminLoginResult) {
                return $user;
            }

            return $this->finish($challenge, $user, $clientIp, $visitorLocale);
        });
        if ($result->outcome === AdminLoginOutcome::Success && $result->user instanceof User) {
            $this->webAuthentication->login(
                $result->user,
                session(AdminLoginChallengeState::REMEMBER_KEY) === true,
            );
            $this->notify($result->user);
        }

        return $result;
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
     * コード表示済みで、まだ有効化していない要求
     *
     * @param  integer|null $challengeId 要求 ID
     * @param  string       $sessionId   セッション ID
     */
    private function open(?int $challengeId, string $sessionId): AdminAuthChallenge|AdminLoginResult
    {
        if ($challengeId === null || $sessionId === '') {
            return new AdminLoginResult(AdminLoginOutcome::ChallengeNotFound);
        }
        $challenge = AdminAuthChallenge::query()
            ->whereKey($challengeId)
            ->where('session_id', $sessionId)
            ->whereNull('consumed_at')
            ->where('expires_at', '>', now())
            ->lockForUpdate()
            ->first();
        if (! $challenge instanceof AdminAuthChallenge) {
            return new AdminLoginResult(AdminLoginOutcome::ChallengeNotFound);
        }
        $credential = AdminTwoFactorCredential::query()
            ->where('user_id', $challenge->user_id)
            ->whereNull('confirmed_at')
            ->lockForUpdate()
            ->first();
        $issued = AdminTwoFactorRecoveryCode::query()->where('user_id', $challenge->user_id)->exists();
        $secret = $challenge->pending_secret;
        if (
            $challenge->type !== AdminAuthChallengeType::TotpEnrollment
            || ! $credential instanceof AdminTwoFactorCredential
            || ! $issued
            || ! is_string($secret)
            || ! hash_equals($credential->secret, $secret)
        ) {
            return new AdminLoginResult(AdminLoginOutcome::Ineligible);
        }

        return $challenge;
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
     * 資格情報を有効化し、remember なしでログイン結果を作る
     *
     * @param  AdminAuthChallenge $challenge     要求
     * @param  User               $user          対象
     * @param  string|null        $clientIp      クライアント IP
     * @param  string|null        $visitorLocale 訪問者 locale
     */
    private function finish(
        AdminAuthChallenge $challenge,
        User $user,
        ?string $clientIp,
        ?string $visitorLocale,
    ): AdminLoginResult {
        $blocked = $this->singleSession->prepareLogin($user, null);
        if ($blocked !== null) {
            $challenge->forceFill(['consumed_at' => now()])->save();

            return new AdminLoginResult($blocked);
        }
        AdminTwoFactorCredential::query()
            ->where('user_id', $user->id)
            ->whereNull('confirmed_at')
            ->update(['confirmed_at' => now()]);
        $challenge->forceFill([
            'consumed_at' => now(),
            'pending_secret' => null,
        ])->save();
        $sessionKey = $this->singleSession->issueKey($user);
        $user->forceFill([
            'admin_session_auth_context' => AdminSessionAuthCondition::Totp->value,
        ])->save();
        $user->refresh();
        $this->activityLogWrite->log('admin.login', $user, actorId: $user->id, clientIp: $clientIp);
        $this->activityLogWrite->log(
            'admin.two_factor.enrolled',
            $user,
            ['condition' => AdminSessionAuthCondition::Totp->value],
            actorId: $user->id,
            clientIp: $clientIp,
        );

        return new AdminLoginResult(
            outcome: AdminLoginOutcome::Success,
            user: $user,
            authenticated: $this->resolveUser->resolve($user, $visitorLocale),
            sessionKey: $sessionKey,
            proof: new AdminSessionAuthProof(
                $user->id,
                (int) $user->admin_auth_version,
                $this->requirement->settingsVersion(),
                AdminSessionAuthCondition::Totp,
                now(),
            ),
        );
    }

    /**
     * 登録完了を本人へ通知する。失敗しても有効化は戻さない
     *
     * @param  User $user 対象
     */
    private function notify(User $user): void
    {
        $locale = is_string($user->admin_locale) && $user->admin_locale !== ''
            ? $user->admin_locale
            : (string) config('app.locale');
        try {
            $user->notify(new AdminTwoFactorEnrolledNotification($locale));
        } catch (Throwable $exception) {
            report($exception);
            $this->activityLogWrite->log(
                'admin.two_factor.notification_failed',
                $user,
                ['notice' => 'enrollment'],
                actorId: $user->id,
            );
        }
    }
}
