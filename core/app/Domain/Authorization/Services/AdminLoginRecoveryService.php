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

/** パスワード確認済み要求で他者リセットの復旧コードを単回消費する */
final readonly class AdminLoginRecoveryService
{
    /**
     * @param AdminTwoFactorRequirement      $requirement    全体の認証条件
     * @param AdminLoginEmailGuard           $guard          本人用コード発行
     * @param AdminLoginEmailService         $email          メール方式の保存確認
     * @param AdminAuthCodeMac               $mac            復旧コード照合
     * @param AdminAuthSessionChallenges     $challenges     失敗回数
     * @param AdminSecurityLimiter           $limiter        試行制限
     * @param ActivityLogWriteService        $log            履歴
     * @param AdminAuthenticationInvalidator $authentication 既存認証と他の要求の失効
     */
    public function __construct(private AdminTwoFactorRequirement $requirement, private AdminLoginEmailGuard $guard, private AdminLoginEmailService $email, private AdminAuthCodeMac $mac, private AdminAuthSessionChallenges $challenges, private AdminSecurityLimiter $limiter, private ActivityLogWriteService $log, private AdminAuthenticationInvalidator $authentication) {}

    /**
     * transaction 内で本人行を先にロックしてから要求を再照合する
     *
     * @param integer|null $challengeId パスワード確認済み要求
     * @param string       $sessionId   同じブラウザー
     * @param string       $code        復旧コード
     * @param string|null  $clientIp    接続元
     */
    public function recover(?int $challengeId, string $sessionId, string $code, ?string $clientIp): AdminLoginResult
    {
        $pending = $this->loginRequest($challengeId, $sessionId);
        if ($pending === null) {
            return new AdminLoginResult(AdminLoginOutcome::ChallengeNotFound);
        }
        $user = User::query()->whereKey($pending->user_id)->lockForUpdate()->first();
        $login = $this->loginRequest($challengeId, $sessionId, true);
        if ($user === null || $login === null || ! $this->eligible($user, $login)) {
            return new AdminLoginResult(AdminLoginOutcome::Ineligible);
        }
        if (! $this->limiter->allow($user, $clientIp, false)) {
            return new AdminLoginResult(AdminLoginOutcome::TooManyAttempts);
        }
        $recovery = $this->recoveryRequest($user);
        if ($recovery === null || ! is_string($recovery->recovery_code_hash) || ! hash_equals($recovery->recovery_code_hash, $this->mac->hashHighEntropyCode(strtolower($code)))) {
            $this->challenges->reject($login);
            $this->limiter->fail($user);
            $this->log->log('admin.two_factor.verification_failed', $user, ['operation' => 'recovery'], $user->id, $clientIp);

            return new AdminLoginResult(AdminLoginOutcome::InvalidCode);
        }
        $recovery->forceFill(['consumed_at' => now(), 'recovery_code_hash' => null])->save();
        $this->log->log('admin.two_factor.recovery_used', $user, ['method' => $this->requirement->method()->value], $user->id, $clientIp);

        return $this->restart($user, $login);
    }

    /**
     * @param integer|null $challengeId 要求 ID
     * @param string       $sessionId   ブラウザー
     * @param boolean      $lock        ロックするか
     */
    private function loginRequest(?int $challengeId, string $sessionId, bool $lock = false): ?AdminAuthChallenge
    {
        if ($challengeId === null || $sessionId === '') {
            return null;
        }
        $query = AdminAuthChallenge::query()->whereKey($challengeId)->where('session_id', $sessionId)
            ->whereIn('type', [AdminAuthChallengeType::Login, AdminAuthChallengeType::EnrollmentEmail])
            ->whereNull('consumed_at')->where('expires_at', '>', now());
        if ($lock) {
            $query->lockForUpdate();
        }

        return $query->first();
    }

    /**
     * @param User               $user  本人
     * @param AdminAuthChallenge $login パスワード確認済み要求
     */
    private function eligible(User $user, AdminAuthChallenge $login): bool
    {
        return ! $user->isLoginDisabled() && $user->canAccessBackend() && $this->requirement->enabled()
            && $login->admin_auth_version === $user->admin_auth_version
            && $login->settings_version === $this->requirement->settingsVersion()
            && $login->credentials_fingerprint === hash('sha256', (string) $user->getAuthPassword());
    }

    /**
     * @param User $user 本人
     */
    private function recoveryRequest(User $user): ?AdminAuthChallenge
    {
        return AdminAuthChallenge::query()->where('user_id', $user->id)->where('type', AdminAuthChallengeType::Recovery)
            ->where('admin_auth_version', $user->admin_auth_version)->where('settings_version', $this->requirement->settingsVersion())
            ->where('credentials_fingerprint', hash('sha256', (string) $user->getAuthPassword()))
            ->where('destination_hash', hash('sha256', mb_strtolower(trim($user->email))))
            ->whereNull('consumed_at')->where('expires_at', '>', now())->lockForUpdate()->first();
    }

    /**
     * 他の認証要求を閉じ、確認済みの現在の要求だけを新しい認証世代で作り直す
     *
     * @param User               $user  本人
     * @param AdminAuthChallenge $login パスワード確認済み要求
     */
    private function restart(User $user, AdminAuthChallenge $login): AdminLoginResult
    {
        $user = $this->authentication->invalidate($user, true);
        $current = AdminAuthChallenge::query()->create([
            'user_id' => $user->id, 'type' => $login->type, 'session_id' => $login->session_id,
            'admin_auth_version' => $user->admin_auth_version, 'settings_version' => $this->requirement->settingsVersion(),
            'credentials_fingerprint' => hash('sha256', (string) $user->getAuthPassword()),
            'expires_at' => $login->expires_at,
        ]);

        return $this->prepare($user, $current);
    }

    /**
     * ログインは完了させず、登録またはコード保存確認へ進める
     *
     * @param User               $user  本人
     * @param AdminAuthChallenge $login パスワード確認済み要求
     */
    private function prepare(User $user, AdminAuthChallenge $login): AdminLoginResult
    {
        $method = $this->requirement->method();
        $login->forceFill([
            'type' => $method === AdminTwoFactorMethod::Totp ? AdminAuthChallengeType::TotpEnrollment : AdminAuthChallengeType::Login,
            'code_hmac' => null, 'hmac_key_id' => null, 'pending_secret' => null,
            'destination_hash' => hash('sha256', mb_strtolower(trim($user->email))),
        ])->save();
        $state = match ($method) {
            AdminTwoFactorMethod::Totp => new AdminLoginChallengeState($login->id, AdminLoginChallengeState::STATUS_ENROLLMENT, $method->value, $login->expires_at ?? now(), null, null, AdminLoginChallengeState::NEXT_START_ENROLLMENT),
            AdminTwoFactorMethod::Email => $this->email->stateFor($login, $user, $this->guard->issueCodes($user)),
        };

        return new AdminLoginResult(outcome: AdminLoginOutcome::AdditionalAuthRequired, user: $user, challenge: $state);
    }
}
