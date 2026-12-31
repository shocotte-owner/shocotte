<?php

declare(strict_types=1);

namespace App\Domain\Member\Actions;

use App\Domain\ActivityLog\Services\ActivityLogWriteService;
use App\Domain\Member\Dto\MemberLoginContext;
use App\Domain\Member\Dto\RegisterMemberResult;
use App\Domain\Member\Policies\MemberEmailVerification;
use App\Domain\Member\Services\MemberAuthenticationService;
use App\Domain\Member\Services\MemberEmailVerificationNotificationService;
use App\Domain\Member\Services\MemberLoginHistoryRecorder;
use App\Domain\Member\Services\MemberProfileService;
use App\Domain\Member\Services\MemberRegistrationService;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Throwable;

/** 会員登録 */
final readonly class RegisterMemberAction
{
    /**
     * @param  MemberRegistrationService                  $registration       会員登録
     * @param  ActivityLogWriteService                    $activityLogWrite   操作履歴書き込み
     * @param  MemberEmailVerificationNotificationService $verificationNotice 確認通知
     * @param  MemberAuthenticationService                $authentication     会員セッション認証
     * @param  MemberLoginHistoryRecorder                 $loginHistory       ログイン履歴記録
     * @param  MemberProfileService                       $profile            プロフィール取得
     * @param  MemberEmailVerification                    $emailVerification  メール確認判定
     */
    public function __construct(
        private MemberRegistrationService $registration,
        private ActivityLogWriteService $activityLogWrite,
        private MemberEmailVerificationNotificationService $verificationNotice,
        private MemberAuthenticationService $authentication,
        private MemberLoginHistoryRecorder $loginHistory,
        private MemberProfileService $profile,
        private MemberEmailVerification $emailVerification,
    ) {}

    /**
     * @param array<string, mixed> $data       検証済み属性
     * @param MemberLoginContext   $context    接続情報
     * @param string               $mailLocale 文面 locale（訪問者 Cookie から解決した値）
     *
     * @throws Throwable 登録transactionが失敗した場合.
     */
    public function execute(
        array $data,
        MemberLoginContext $context,
        string $mailLocale,
    ): RegisterMemberResult {
        $user = DB::transaction(
            fn () => $this->registration->register($data),
        );
        $this->activityLogWrite->log(
            'member.registered',
            $user,
            clientIp: $context->ipAddress,
        );

        if ($this->emailVerification->isEnabled()) {
            $this->verificationNotice->send($user, $mailLocale);

            return new RegisterMemberResult(
                user: $user,
                emailVerificationRequired: true,
                profile: null,
            );
        }

        $this->authentication->login($user);
        $this->recordLoginHistory($user, $context);

        return new RegisterMemberResult(
            user: $user,
            emailVerificationRequired: false,
            profile: $this->profile->show($user, $mailLocale),
        );
    }

    /**
     * 履歴記録失敗を登録成功へ波及させず報告する
     *
     * @param  User               $user    登録会員
     * @param  MemberLoginContext $context 接続情報
     */
    private function recordLoginHistory(User $user, MemberLoginContext $context): void
    {
        try {
            DB::transaction(
                fn () => $this->loginHistory->record($user, $context),
            );
        } catch (Throwable $e) {
            report($e);
        }
    }
}
