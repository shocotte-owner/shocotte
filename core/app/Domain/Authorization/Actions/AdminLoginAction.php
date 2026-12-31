<?php

declare(strict_types=1);

namespace App\Domain\Authorization\Actions;

use App\Domain\ActivityLog\Services\ActivityLogWriteService;
use App\Domain\Authorization\Dto\AdminLoginResult;
use App\Domain\Authorization\Dto\AdminSessionAuthProof;
use App\Domain\Authorization\Enums\AdminLoginOutcome;
use App\Domain\Authorization\Enums\AdminSessionAuthCondition;
use App\Domain\Authorization\Enums\AdminSingleSessionPolicy;
use App\Domain\Authorization\Services\AdminLoginChallengeService;
use App\Domain\Authorization\Services\AdminSingleSessionService;
use App\Domain\Authorization\Services\AdminTwoFactorRequirement;
use App\Domain\Authorization\Services\AuthenticatedUserResolveService;
use App\Domain\Authorization\Services\BackendAccessService;
use App\Domain\Authorization\Services\WebAuthenticationService;
use App\Models\User;
use Illuminate\Auth\AuthenticationException;
use Illuminate\Cache\RateLimiter;
use Illuminate\Support\Facades\Cache;
use Random\RandomException;

/** 管理画面ログイン */
final readonly class AdminLoginAction
{
    /**
     * @param WebAuthenticationService        $webAuthentication Web認証
     * @param BackendAccessService            $backendAccess     管理画面アクセス判定
     * @param AdminSingleSessionService       $singleSession     同時セッション制御
     * @param AuthenticatedUserResolveService $resolveUser       認証ユーザー状態
     * @param ActivityLogWriteService         $activityLogWrite  操作履歴書き込み
     * @param AdminTwoFactorRequirement       $requirement       二段階認証の要否
     * @param AdminLoginChallengeService      $challenges        未完了の認証要求
     */
    public function __construct(
        private WebAuthenticationService $webAuthentication,
        private BackendAccessService $backendAccess,
        private AdminSingleSessionService $singleSession,
        private AuthenticatedUserResolveService $resolveUser,
        private ActivityLogWriteService $activityLogWrite,
        private AdminTwoFactorRequirement $requirement,
        private AdminLoginChallengeService $challenges,
    ) {}

    /**
     * @param array{email: string, password: string} $credentials       資格情報
     * @param boolean                                $remember          ログイン状態を保持するか
     * @param User|null                              $currentUser       現在の認証ユーザー
     * @param string|null                            $currentSessionKey 今回のセッションに載っているキー
     * @param string|null                            $clientIp          クライアント IP（操作履歴用）
     * @param string|null                            $visitorLocale     訪問者 locale
     * @param string|null                            $browserSessionId  再生成前のセッション ID
     *
     * @throws AuthenticationException 認証処理が失敗した場合
     * @throws RandomException         セッションキー生成に失敗した場合
     */
    public function execute(
        array $credentials,
        bool $remember,
        ?User $currentUser,
        ?string $currentSessionKey = null,
        ?string $clientIp = null,
        ?string $visitorLocale = null,
        ?string $browserSessionId = null,
    ): AdminLoginResult {
        if ($currentUser !== null && ! $this->backendAccess->allows($currentUser)) {
            return new AdminLoginResult(AdminLoginOutcome::MemberSessionConflict);
        }

        if (! $this->allowPasswordAttempt($credentials['email'], $clientIp)) {
            return new AdminLoginResult(AdminLoginOutcome::TooManyAttempts);
        }

        $user = $this->webAuthentication->validateCredentials($credentials);
        if ($user === null) {
            return new AdminLoginResult(AdminLoginOutcome::InvalidCredentials);
        }

        if ($user->isLoginDisabled()) {
            return new AdminLoginResult(AdminLoginOutcome::LoginDisabled);
        }

        if (! $this->backendAccess->allows($user)) {
            return new AdminLoginResult(AdminLoginOutcome::BackendAccessDenied);
        }

        if ($this->additionalAuthRequired($user)) {
            return new AdminLoginResult(
                outcome: AdminLoginOutcome::AdditionalAuthRequired,
                challenge: $this->challenges->open($user, $browserSessionId),
            );
        }

        return $this->completeLogin(
            $credentials,
            $remember,
            $user,
            $currentSessionKey,
            $clientIp,
            $visitorLocale,
        );
    }

    /**
     * 再生成したセッションへ、未完了要求を結び付ける
     *
     * @param integer $challengeId 要求 ID
     * @param string  $sessionId   再生成後のセッション ID
     */
    public function bindChallengeSession(int $challengeId, string $sessionId): void
    {
        $this->challenges->bindSession($challengeId, $sessionId);
    }

    /**
     * @param array{email: string, password: string} $credentials       資格情報
     * @param boolean                                $remember          ログイン状態を保持するか
     * @param User                                   $user              資格情報を確認したユーザー
     * @param string|null                            $currentSessionKey 今回のセッションに載っているキー
     * @param string|null                            $clientIp          クライアント IP
     * @param string|null                            $visitorLocale     訪問者 locale
     *
     * @throws AuthenticationException 他端末の無効化に失敗した場合
     * @throws RandomException         セッションキー生成に失敗した場合
     */
    private function completeLogin(
        array $credentials,
        bool $remember,
        User $user,
        ?string $currentSessionKey,
        ?string $clientIp,
        ?string $visitorLocale,
    ): AdminLoginResult {
        $policy = $this->singleSession->policy();
        $rejectNew = match ($policy) {
            AdminSingleSessionPolicy::RejectNew => $this->singleSession->hasOtherActiveSession(
                $user,
                $currentSessionKey,
            ),
            AdminSingleSessionPolicy::InvalidatePrevious => false,
        };
        if ($rejectNew) {
            return new AdminLoginResult(AdminLoginOutcome::AlreadyLoggedIn);
        }

        $loggedIn = $this->webAuthentication->attempt($credentials, $remember);
        if ($loggedIn === null) {
            return new AdminLoginResult(AdminLoginOutcome::InvalidCredentials);
        }

        match ($policy) {
            AdminSingleSessionPolicy::InvalidatePrevious => $this->singleSession->invalidateOtherDevices(
                $credentials['password'],
            ),
            AdminSingleSessionPolicy::RejectNew => null,
        };

        $sessionKey = $this->singleSession->issueKey($loggedIn);
        $proof = $this->environmentBypassProof($loggedIn, $clientIp);
        $this->activityLogWrite->log(
            'admin.login',
            $loggedIn,
            actorId: $loggedIn->id,
            clientIp: $clientIp,
        );

        return new AdminLoginResult(
            outcome: AdminLoginOutcome::Success,
            user: $loggedIn,
            authenticated: $this->resolveUser->resolve($loggedIn, $visitorLocale),
            sessionKey: $sessionKey,
            proof: $proof,
        );
    }

    /**
     * サイトが ON で、このユーザーは追加認証を省略できない
     *
     * @param User $user 資格情報を確認したユーザー
     */
    private function additionalAuthRequired(User $user): bool
    {
        if (! $this->requirement->enabled()) {
            return false;
        }

        return $this->requirement->expectedCondition($user)
            !== AdminSessionAuthCondition::SuperuserEnvironment;
    }

    /**
     * 環境変数で追加認証を省略した完了証明。省略していないときは null
     *
     * @param User        $user     ログインしたユーザー
     * @param string|null $clientIp クライアント IP
     */
    private function environmentBypassProof(User $user, ?string $clientIp): ?AdminSessionAuthProof
    {
        if (! $this->requirement->enabled()) {
            return null;
        }

        $user->refresh();
        $condition = AdminSessionAuthCondition::SuperuserEnvironment;
        $user->forceFill([
            'admin_session_auth_context' => $condition->value,
        ])->save();
        $this->activityLogWrite->log(
            'admin.two_factor.environment_bypass',
            $user,
            ['condition' => $condition->value],
            actorId: $user->id,
            clientIp: $clientIp,
        );

        return new AdminSessionAuthProof(
            $user->id,
            $user->admin_auth_version,
            $this->requirement->settingsVersion(),
            $condition,
            now(),
        );
    }

    /**
     * パスワード確認の回数。識別値と IP の両方を数え、成功では解除しない
     *
     * @param string      $email    メールアドレス
     * @param string|null $clientIp クライアント IP
     */
    private function allowPasswordAttempt(string $email, ?string $clientIp): bool
    {
        $limiter = new RateLimiter(Cache::store('database'));
        $ip = $clientIp === null || $clientIp === '' ? 'unknown' : $clientIp;
        $identifierKey = 'admin-login-password:'.hash('sha256', mb_strtolower(trim($email)).'|'.$ip);
        $ipKey = 'admin-login-password-ip:'.$ip;
        $identifierLimit = (int) config('shocotte.admin_two_factor.password_attempts_per_identifier');
        $ipLimit = (int) config('shocotte.admin_two_factor.password_attempts_per_ip');
        if (
            $limiter->tooManyAttempts($identifierKey, $identifierLimit)
            || $limiter->tooManyAttempts($ipKey, $ipLimit)
        ) {
            return false;
        }

        $limiter->hit(
            $identifierKey,
            (int) config('shocotte.admin_two_factor.password_attempts_per_identifier_decay_seconds'),
        );
        $limiter->hit(
            $ipKey,
            (int) config('shocotte.admin_two_factor.password_attempts_per_ip_decay_seconds'),
        );

        return true;
    }
}
