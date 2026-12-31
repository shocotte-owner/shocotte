<?php

declare(strict_types=1);

namespace App\Domain\Member\Actions;

use App\Domain\Authorization\Dto\AdminLoginChallengeState;
use App\Domain\Authorization\Services\AdminLoginChallengeService;
use App\Domain\Member\Dto\MemberLoginContext;
use App\Domain\Member\Dto\MemberProfileResult;
use App\Domain\Member\Exceptions\MemberLoginThrottled;
use App\Domain\Member\Services\MemberAuthenticationService;
use App\Domain\Member\Services\MemberLoginHistoryRecorder;
use App\Domain\Member\Services\MemberLoginRateLimiter;
use App\Domain\Member\Services\MemberProfileService;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Throwable;

/**
 * 会員ログイン
 */
final readonly class AuthenticateMemberAction
{
    /**
     * @param MemberAuthenticationService $authentication  会員認証
     * @param MemberLoginHistoryRecorder  $loginHistory    ログイン履歴記録
     * @param MemberProfileService        $profile         プロフィール取得
     * @param AdminLoginChallengeService  $loginChallenges 管理ログインの未完了要求
     * @param MemberLoginRateLimiter      $rateLimiter     試行回数制限
     */
    public function __construct(
        private MemberAuthenticationService $authentication,
        private MemberLoginHistoryRecorder $loginHistory,
        private MemberProfileService $profile,
        private AdminLoginChallengeService $loginChallenges,
        private MemberLoginRateLimiter $rateLimiter,
    ) {}

    /**
     * @param  array<string, mixed> $credentials   資格情報
     * @param  boolean              $remember      ログイン状態を保持するか
     * @param  MemberLoginContext   $context       接続情報
     * @param  string|null          $visitorLocale 訪問者 locale（省略時は主言語）
     *
     * @throws MemberLoginThrottled 試行回数が上限を超えている場合.
     */
    public function execute(
        array $credentials,
        bool $remember,
        MemberLoginContext $context,
        ?string $visitorLocale = null,
    ): MemberProfileResult {
        $this->rateLimiter->attempt((string) ($credentials['email'] ?? ''), $context->ipAddress);
        $user = $this->authentication->authenticate($credentials, $remember);
        $this->discardAdminLoginChallenge();
        $this->recordLoginHistory($user, $context);

        return $this->profile->show($user, $visitorLocale);
    }

    /** 同じブラウザーで残っている管理ログイン要求を破棄する */
    private function discardAdminLoginChallenge(): void
    {
        if (! session()->isStarted()) {
            return;
        }

        $held = session()->get(AdminLoginChallengeState::SESSION_KEY);
        $this->loginChallenges->discardForSession(
            session()->getId(),
            is_int($held) ? $held : null,
        );
        session()->forget(AdminLoginChallengeState::SESSION_KEY);
    }

    /**
     * 履歴記録失敗をログイン成功へ波及させず報告する
     *
     * @param  User               $user    ログイン会員
     * @param  MemberLoginContext $context 接続情報
     */
    private function recordLoginHistory(
        User $user,
        MemberLoginContext $context,
    ): void {
        try {
            DB::transaction(
                fn () => $this->loginHistory->record($user, $context),
            );
        } catch (Throwable $e) {
            report($e);
        }
    }
}
