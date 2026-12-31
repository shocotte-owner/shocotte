<?php

declare(strict_types=1);

namespace App\Domain\Authorization\Actions;

use App\Domain\ActivityLog\Services\ActivityLogWriteService;
use App\Domain\Authorization\Dto\AdminLoginChallengeState;
use App\Domain\Authorization\Dto\AdminLoginResult;
use App\Domain\Authorization\Dto\AdminSessionAuthProof;
use App\Domain\Authorization\Enums\AdminAuthChallengeType;
use App\Domain\Authorization\Enums\AdminLoginOutcome;
use App\Domain\Authorization\Enums\AdminSessionAuthCondition;
use App\Domain\Authorization\Enums\AdminTwoFactorMethod;
use App\Domain\Authorization\Services\AdminAuthCodeMac;
use App\Domain\Authorization\Services\AdminLoginEmailDispatch;
use App\Domain\Authorization\Services\AdminSingleSessionService;
use App\Domain\Authorization\Services\AdminTotp;
use App\Domain\Authorization\Services\AdminTwoFactorRequirement;
use App\Domain\Authorization\Services\AuthenticatedUserResolveService;
use App\Domain\Authorization\Services\BackendAccessService;
use App\Domain\Authorization\Services\WebAuthenticationService;
use App\Models\AdminAuthChallenge;
use App\Models\AdminTwoFactorCredential;
use App\Models\AdminTwoFactorRecoveryCode;
use App\Models\User;
use App\Notifications\AdminTwoFactorRecoveryCodeUsedNotification;
use Illuminate\Cache\RateLimiter;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Throwable;

/** 登録済み TOTP または本人用リカバリーコードで管理ログインを完了する */
final readonly class VerifyAdminLoginChallengeAction
{
    /**
     * @param WebAuthenticationService        $webAuthentication Web 認証
     * @param BackendAccessService            $backendAccess     管理画面アクセス
     * @param AdminSingleSessionService       $singleSession     有効キー
     * @param AuthenticatedUserResolveService $resolveUser       認証ユーザー状態
     * @param ActivityLogWriteService         $activityLogWrite  操作履歴
     * @param AdminTwoFactorRequirement       $requirement       二段階認証の要否
     * @param AdminTotp                       $totp              TOTP
     * @param AdminAuthCodeMac                $codeMac           リカバリーコードのハッシュ
     * @param AdminLoginEmailDispatch         $emailDispatch     メール確認の振り分け
     */
    public function __construct(
        private WebAuthenticationService $webAuthentication,
        private BackendAccessService $backendAccess,
        private AdminSingleSessionService $singleSession,
        private AuthenticatedUserResolveService $resolveUser,
        private ActivityLogWriteService $activityLogWrite,
        private AdminTwoFactorRequirement $requirement,
        private AdminTotp $totp,
        private AdminAuthCodeMac $codeMac,
        private AdminLoginEmailDispatch $emailDispatch,
    ) {}

    /**
     * @param  integer|null $challengeId   セッション上の要求 ID
     * @param  string       $sessionId     現在のセッション ID
     * @param  string       $code          入力コード。先頭ゼロは残す
     * @param  string|null  $clientIp      クライアント IP
     * @param  string|null  $visitorLocale 訪問者 locale
     */
    public function execute(
        ?int $challengeId,
        string $sessionId,
        string $code,
        ?string $clientIp,
        ?string $visitorLocale = null,
    ): AdminLoginResult {
        $delegated = $this->emailDispatch->verify(
            $challengeId,
            $sessionId,
            $code,
            $clientIp,
            $visitorLocale,
        );
        if ($delegated !== null) {
            return $delegated;
        }

        $limiter = new RateLimiter(Cache::store('database'));
        $ipKey = 'admin-login-verify-ip:'.($clientIp ?: 'unknown');
        if ($limiter->tooManyAttempts($ipKey, (int) config('shocotte.admin_two_factor.verify_attempts_per_ip'))) {
            return new AdminLoginResult(AdminLoginOutcome::TooManyAttempts);
        }
        $limiter->hit($ipKey, (int) config('shocotte.admin_two_factor.verify_attempts_per_ip_decay_seconds'));

        $preview = $this->openChallenge($challengeId, $sessionId, false);
        if ($preview === null) {
            return new AdminLoginResult(AdminLoginOutcome::ChallengeNotFound);
        }
        $userKey = 'admin-login-verify-user:'.$preview->user_id;
        if ($limiter->tooManyAttempts($userKey, (int) config('shocotte.admin_two_factor.user_failure_limit'))) {
            return new AdminLoginResult(AdminLoginOutcome::TooManyAttempts);
        }

        $result = DB::transaction(fn (): AdminLoginResult => $this->consume(
            $preview->id,
            $sessionId,
            $code,
            $clientIp,
            $visitorLocale,
        ));
        if ($result->outcome === AdminLoginOutcome::Success && $result->user instanceof User) {
            $this->webAuthentication->login(
                $result->user,
                session(AdminLoginChallengeState::REMEMBER_KEY) === true,
            );
            $this->notifyRecoveryUsed($result);
        }

        return $result;
    }

    /**
     * @param  integer     $challengeId   要求 ID
     * @param  string      $sessionId     セッション ID
     * @param  string      $code          入力コード
     * @param  string|null $clientIp      クライアント IP
     * @param  string|null $visitorLocale 訪問者 locale
     */
    private function consume(
        int $challengeId,
        string $sessionId,
        string $code,
        ?string $clientIp,
        ?string $visitorLocale,
    ): AdminLoginResult {
        $challenge = $this->openChallenge($challengeId, $sessionId, true);
        if ($challenge === null) {
            return new AdminLoginResult(AdminLoginOutcome::ChallengeNotFound);
        }

        $user = User::query()->whereKey($challenge->user_id)->lockForUpdate()->first();
        if (! $user instanceof User || ! $this->eligible($user, $challenge)) {
            $challenge->forceFill(['consumed_at' => now()])->save();

            return new AdminLoginResult(AdminLoginOutcome::Ineligible);
        }
        $blocked = $this->singleSession->prepareLogin($user, null);
        if ($blocked !== null) {
            $challenge->forceFill(['consumed_at' => now()])->save();

            return new AdminLoginResult($blocked);
        }

        $recovery = $this->matchingRecoveryCode($user, $code);
        if ($recovery === null && ! $this->acceptTotp($user, $code)) {
            return $this->rejectCode($challenge, $user, $clientIp);
        }
        if ($recovery !== null) {
            $recovery->forceFill(['used_at' => now()])->save();
        }

        $challenge->forceFill(['consumed_at' => now()])->save();
        $sessionKey = $this->singleSession->issueKey($user);
        $user->forceFill([
            'admin_session_auth_context' => AdminSessionAuthCondition::Totp->value,
        ])->save();
        $user->refresh();
        $this->activityLogWrite->log('admin.login', $user, actorId: $user->id, clientIp: $clientIp);
        if ($recovery !== null) {
            $this->activityLogWrite->log(
                'admin.two_factor.recovery_code_used',
                $user,
                ['condition' => AdminSessionAuthCondition::Totp->value],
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
                $user->admin_auth_version,
                $this->requirement->settingsVersion(),
                AdminSessionAuthCondition::Totp,
                now(),
            ),
            recoveryCodeUsed: $recovery !== null,
        );
    }

    /**
     * @param  User   $user 対象
     * @param  string $code 入力コード
     */
    private function acceptTotp(User $user, string $code): bool
    {
        $credential = AdminTwoFactorCredential::query()
            ->where('user_id', $user->id)
            ->whereNotNull('confirmed_at')
            ->lockForUpdate()
            ->first();
        if ($credential === null) {
            return false;
        }

        $step = $this->totp->matchingStep(
            $credential->secret,
            $code,
            now()->getTimestamp(),
            $credential->last_used_step,
        );
        if ($step === null) {
            return false;
        }

        $credential->forceFill(['last_used_step' => $step])->save();

        return true;
    }

    /**
     * @param  AdminAuthChallenge $challenge 要求
     * @param  User               $user      対象
     * @param  string|null        $clientIp  クライアント IP
     */
    private function rejectCode(AdminAuthChallenge $challenge, User $user, ?string $clientIp): AdminLoginResult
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
     * @param  integer|null $challengeId 要求 ID
     * @param  string       $sessionId   セッション ID
     * @param  boolean      $lock        行ロックするか
     */
    private function openChallenge(?int $challengeId, string $sessionId, bool $lock): ?AdminAuthChallenge
    {
        if ($challengeId === null || $sessionId === '') {
            return null;
        }

        $query = AdminAuthChallenge::query()
            ->whereKey($challengeId)
            ->where('session_id', $sessionId)
            ->where('type', AdminAuthChallengeType::Login->value)
            ->whereNull('consumed_at')
            ->where('expires_at', '>', now());
        if ($lock) {
            $query->lockForUpdate();
        }

        return $query->first();
    }

    /**
     * @param  User               $user      再読込したユーザー
     * @param  AdminAuthChallenge $challenge 要求
     */
    private function eligible(User $user, AdminAuthChallenge $challenge): bool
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
     * @param  User   $user 対象
     * @param  string $code 入力コード
     */
    private function matchingRecoveryCode(User $user, string $code): ?AdminTwoFactorRecoveryCode
    {
        $hash = $this->codeMac->hashHighEntropyCode($code);
        $matched = null;
        $rows = AdminTwoFactorRecoveryCode::query()
            ->where('user_id', $user->id)
            ->whereNull('used_at')
            ->lockForUpdate()
            ->get();
        foreach ($rows as $row) {
            if (strlen($row->code_hash) === strlen($hash) && hash_equals($row->code_hash, $hash)) {
                $matched = $row;
            }
        }

        return $matched;
    }

    /**
     * リカバリーコード利用を通知する。失敗しても消費は戻さない
     *
     * @param  AdminLoginResult $result 検証結果
     */
    private function notifyRecoveryUsed(AdminLoginResult $result): void
    {
        $user = $result->user;
        if (! $result->recoveryCodeUsed || ! $user instanceof User) {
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
