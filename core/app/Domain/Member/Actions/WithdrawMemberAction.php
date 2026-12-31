<?php

declare(strict_types=1);

namespace App\Domain\Member\Actions;

use App\Domain\ActivityLog\Services\ActivityLogWriteService;
use App\Domain\Mail\Resolvers\TransactionalMailTemplateResolver;
use App\Domain\Member\Policies\MemberSiteFlags;
use App\Domain\Member\Services\MemberAuthenticationService;
use App\Domain\User\Services\UserDeletionService;
use App\Models\User;
use App\Notifications\MemberWithdrawalNotification;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Notification;
use Throwable;

/**
 * 会員退会
 */
final readonly class WithdrawMemberAction
{
    /**
     * @param  ActivityLogWriteService           $activityLogWrite 操作履歴書き込み
     * @param  UserDeletionService               $userDeletion     ユーザー無効化
     * @param  MemberAuthenticationService       $authentication   会員認証
     * @param  MemberSiteFlags                   $siteFlags        会員機能フラグ
     * @param  TransactionalMailTemplateResolver $mailTemplates    メール文面解決
     */
    public function __construct(
        private ActivityLogWriteService $activityLogWrite,
        private UserDeletionService $userDeletion,
        private MemberAuthenticationService $authentication,
        private MemberSiteFlags $siteFlags,
        private TransactionalMailTemplateResolver $mailTemplates,
    ) {}

    /**
     * マスク前に操作履歴を記録してアカウントを無効化する
     *
     * 退会完了メールは匿名化前の宛先へ、deactivate 成功後に送る。送信失敗でも退会は成功とする
     *
     * @param User   $user       対象会員
     * @param string $mailLocale 文面 locale（訪問者 Cookie から解決した値）
     *
     * @throws Throwable 会員退会transactionが失敗した場合.
     */
    public function execute(User $user, string $mailLocale): void
    {
        $email = trim((string) $user->email);
        $name = trim((string) ($user->name ?? ''));
        if ($name === '') {
            $name = $email;
        }

        $shouldSendWithdrawalEmail = $this->siteFlags->isWithdrawalEmailEnabled()
            && $email !== '';

        DB::transaction(function () use ($user): void {
            $this->activityLogWrite->log('member.withdrawn', $user);
            $this->userDeletion->deactivate($user);
        });
        $this->authentication->logout();

        if (! $shouldSendWithdrawalEmail) {
            return;
        }

        $this->sendWithdrawalEmail($email, $name, $mailLocale);
    }

    /**
     * 退会完了メールを送る（失敗はログのみ）
     *
     * @param  string $email      宛先
     * @param  string $name       表示名
     * @param  string $mailLocale 文面 locale
     */
    private function sendWithdrawalEmail(string $email, string $name, string $mailLocale): void
    {
        try {
            Notification::route('mail', $email)->notify(
                new MemberWithdrawalNotification(
                    $email,
                    $name,
                    $this->mailTemplates,
                    $mailLocale,
                ),
            );
        } catch (Throwable $exception) {
            Log::error('Member withdrawal email failed.', [
                'email' => $email,
                'exception' => $exception->getMessage(),
            ]);
        }
    }
}
