<?php

declare(strict_types=1);

namespace App\Domain\Authorization\Services;

use App\Domain\ActivityLog\Services\ActivityLogWriteService;
use App\Domain\Authorization\Dto\AdminLoginChallengeState;
use App\Domain\Authorization\Dto\AdminLoginResult;
use App\Domain\Authorization\Dto\AdminSessionAuthProof;
use App\Domain\Authorization\Enums\AdminLoginOutcome;
use App\Domain\Authorization\Enums\AdminSessionAuthCondition;
use App\Models\AdminAuthChallenge;
use App\Models\User;
use App\Notifications\AdminTwoFactorRecoveryCodeUsedNotification;
use Illuminate\Cache\RateLimiter;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Throwable;

/**
 * メール方式のコード確認と、初回の保存確認
 *
 * 保存確認の前はログインしない。
 */
final readonly class AdminLoginEmailVerifier
{
    /**
     * @param AdminLoginEmailGuard            $guard             要求の資格
     * @param AdminLoginEmailService          $mail              応答の状態
     * @param AdminAuthCodeMac                $codeMac           コードの HMAC とハッシュ
     * @param ActivityLogWriteService         $activityLogWrite  操作履歴
     * @param WebAuthenticationService        $webAuthentication Web 認証
     * @param AdminSingleSessionService       $singleSession     有効キー
     * @param AuthenticatedUserResolveService $resolveUser       認証ユーザー状態
     * @param AdminTwoFactorRequirement       $requirement       二段階認証の要否
     */
    public function __construct(
        private AdminLoginEmailGuard $guard,
        private AdminLoginEmailService $mail,
        private AdminAuthCodeMac $codeMac,
        private ActivityLogWriteService $activityLogWrite,
        private WebAuthenticationService $webAuthentication,
        private AdminSingleSessionService $singleSession,
        private AuthenticatedUserResolveService $resolveUser,
        private AdminTwoFactorRequirement $requirement,
    ) {}

    /**
     * @param  integer|null $challengeId   セッション上の要求 ID
     * @param  string       $sessionId     現在のセッション ID
     * @param  string       $code          入力コード。先頭ゼロは残す
     * @param  string|null  $clientIp      クライアント IP
     * @param  string|null  $visitorLocale 訪問者 locale
     */
    public function verify(
        ?int $challengeId,
        string $sessionId,
        string $code,
        ?string $clientIp,
        ?string $visitorLocale = null,
    ): AdminLoginResult {
        if (! $this->guard->allowIp($clientIp)) {
            return new AdminLoginResult(AdminLoginOutcome::TooManyAttempts);
        }
        $result = DB::transaction(
            fn (): AdminLoginResult => $this->decide($challengeId, $sessionId, $code, $clientIp, $visitorLocale),
        );
        $this->enter($result);

        return $result;
    }

    /**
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
        if (! $this->guard->allowIp($clientIp)) {
            return new AdminLoginResult(AdminLoginOutcome::TooManyAttempts);
        }
        $result = DB::transaction(function () use ($challengeId, $sessionId, $clientIp, $visitorLocale): AdminLoginResult {
            $challenge = $this->guard->openRow($challengeId, $sessionId, true);
            if (! $challenge instanceof AdminAuthChallenge) {
                return new AdminLoginResult(AdminLoginOutcome::ChallengeNotFound);
            }
            if (! $this->guard->awaitingAcknowledge($challenge)) {
                return new AdminLoginResult(AdminLoginOutcome::Ineligible);
            }
            $user = User::query()->whereKey($challenge->user_id)->lockForUpdate()->first();
            if (! $user instanceof User || ! $this->guard->stillEligible($user, $challenge)) {
                $challenge->forceFill(['consumed_at' => now()])->save();

                return new AdminLoginResult(AdminLoginOutcome::Ineligible);
            }

            return $this->finish($challenge, $user, $clientIp, $visitorLocale, false);
        });
        $this->enter($result);

        return $result;
    }

    /**
     * @param  integer|null $challengeId   要求 ID
     * @param  string       $sessionId     セッション ID
     * @param  string       $code          入力コード
     * @param  string|null  $clientIp      クライアント IP
     * @param  string|null  $visitorLocale 訪問者 locale
     */
    private function decide(
        ?int $challengeId,
        string $sessionId,
        string $code,
        ?string $clientIp,
        ?string $visitorLocale,
    ): AdminLoginResult {
        $challenge = $this->guard->openRow($challengeId, $sessionId, true);
        if (! $challenge instanceof AdminAuthChallenge) {
            return new AdminLoginResult(AdminLoginOutcome::ChallengeNotFound);
        }
        $ready = $this->ready($challenge);
        if ($ready instanceof AdminLoginResult) {
            return $ready;
        }
        $user = $ready;
        $limiter = new RateLimiter(Cache::store('database'));
        $userKey = 'admin-login-verify-user:'.$user->id;
        $recovery = $this->guard->matchingRecovery($user, $code);
        if ($recovery === null && ! $this->codeMatches($challenge, $code)) {
            return $this->reject($challenge, $user, $clientIp, $limiter, $userKey);
        }
        if ($recovery !== null) {
            $recovery->forceFill(['used_at' => now()])->save();

            return $this->finish($challenge, $user, $clientIp, $visitorLocale, true);
        }
        if (! $this->guard->setupFinished($user)) {
            $codes = $this->guard->issueCodes($user);
            $challenge->forceFill(['code_hmac' => null, 'hmac_key_id' => null])->save();

            return new AdminLoginResult(
                outcome: AdminLoginOutcome::AdditionalAuthRequired,
                challenge: $this->mail->stateFor($challenge, $user, $codes),
            );
        }

        return $this->finish($challenge, $user, $clientIp, $visitorLocale, false);
    }

    /**
     * @param  AdminAuthChallenge $challenge 要求
     */
    private function ready(AdminAuthChallenge $challenge): AdminLoginResult|User
    {
        if ($this->guard->awaitingAcknowledge($challenge)) {
            return new AdminLoginResult(AdminLoginOutcome::Ineligible);
        }
        $user = User::query()->whereKey($challenge->user_id)->lockForUpdate()->first();
        if (! $user instanceof User || ! $this->guard->stillEligible($user, $challenge)) {
            $challenge->forceFill(['consumed_at' => now()])->save();

            return new AdminLoginResult(AdminLoginOutcome::Ineligible);
        }
        $limiter = new RateLimiter(Cache::store('database'));
        $userKey = 'admin-login-verify-user:'.$user->id;
        if ($limiter->tooManyAttempts($userKey, (int) config('shocotte.admin_two_factor.user_failure_limit'))) {
            return new AdminLoginResult(AdminLoginOutcome::TooManyAttempts);
        }

        return $user;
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
     * @param  AdminAuthChallenge $challenge 要求
     * @param  User               $user      対象
     * @param  string|null        $clientIp  クライアント IP
     * @param  RateLimiter        $limiter   失敗回数
     * @param  string             $userKey   ユーザー単位のキー
     */
    private function reject(
        AdminAuthChallenge $challenge,
        User $user,
        ?string $clientIp,
        RateLimiter $limiter,
        string $userKey,
    ): AdminLoginResult {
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

    /**
     * @param  AdminAuthChallenge $challenge     要求
     * @param  User               $user          対象
     * @param  string|null        $clientIp      クライアント IP
     * @param  string|null        $visitorLocale 訪問者 locale
     * @param  boolean            $recoveryUsed  リカバリーコードを消費したか
     */
    private function finish(
        AdminAuthChallenge $challenge,
        User $user,
        ?string $clientIp,
        ?string $visitorLocale,
        bool $recoveryUsed,
    ): AdminLoginResult {
        $blocked = $this->singleSession->prepareLogin($user, null);
        if ($blocked !== null) {
            $challenge->forceFill(['consumed_at' => now(), 'code_hmac' => null, 'hmac_key_id' => null])->save();

            return new AdminLoginResult($blocked);
        }
        $challenge->forceFill(['consumed_at' => now(), 'code_hmac' => null, 'hmac_key_id' => null])->save();
        $sessionKey = $this->singleSession->issueKey($user);
        $user->forceFill(['admin_session_auth_context' => AdminSessionAuthCondition::Email->value])->save();
        $user->refresh();
        $this->activityLogWrite->log('admin.login', $user, actorId: $user->id, clientIp: $clientIp);
        if ($recoveryUsed) {
            $this->activityLogWrite->log(
                'admin.two_factor.recovery_code_used',
                $user,
                ['condition' => AdminSessionAuthCondition::Email->value],
                actorId: $user->id,
                clientIp: $clientIp,
            );
        }

        return new AdminLoginResult(
            outcome: AdminLoginOutcome::Success,
            user: $user,
            authenticated: $this->resolveUser->resolve($user, $visitorLocale),
            sessionKey: $sessionKey,
            proof: new AdminSessionAuthProof(
                $user->id,
                (int) $user->admin_auth_version,
                $this->requirement->settingsVersion(),
                AdminSessionAuthCondition::Email,
                now(),
            ),
            recoveryCodeUsed: $recoveryUsed,
        );
    }

    /**
     * @param  AdminLoginResult $result 検証結果
     */
    private function enter(AdminLoginResult $result): void
    {
        $user = $result->user;
        if ($result->outcome !== AdminLoginOutcome::Success || ! $user instanceof User) {
            return;
        }
        $this->webAuthentication->login($user, session(AdminLoginChallengeState::REMEMBER_KEY) === true);
        if (! $result->recoveryCodeUsed) {
            return;
        }
        $locale = is_string($user->admin_locale) && $user->admin_locale !== ''
            ? $user->admin_locale
            : (string) config('app.locale');
        try {
            $user->notify(new AdminTwoFactorRecoveryCodeUsedNotification($locale));
        } catch (Throwable $exception) {
            report($exception);
            $this->activityLogWrite->log(
                'admin.two_factor.notification_failed',
                $user,
                ['notice' => 'recovery_code_used'],
                actorId: $user->id,
            );
        }
    }
}
