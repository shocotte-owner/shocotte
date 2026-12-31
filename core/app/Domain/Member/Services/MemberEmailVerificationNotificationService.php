<?php

declare(strict_types=1);

namespace App\Domain\Member\Services;

use App\Domain\Mail\Resolvers\TransactionalMailTemplateResolver;
use App\Domain\Member\Policies\MemberEmailVerification;
use App\Models\User;
use App\Notifications\MemberVerifyEmailNotification;

/**
 * 会員メールアドレス確認通知
 */
final readonly class MemberEmailVerificationNotificationService
{
    /**
     * @param  MemberEmailVerification           $emailVerification メール確認判定
     * @param  TransactionalMailTemplateResolver $mailTemplates     メールテンプレート解決
     */
    public function __construct(
        private MemberEmailVerification $emailVerification,
        private TransactionalMailTemplateResolver $mailTemplates,
    ) {}

    /**
     * 確認メールを送信する
     *
     * @param  User   $user       対象会員
     * @param  string $mailLocale 文面 locale（訪問者 Cookie から解決した値）
     */
    public function send(User $user, string $mailLocale): void
    {
        if (! $user->isCustomer() || $user->trashed()) {
            return;
        }

        $user->notify(new MemberVerifyEmailNotification(
            $this->mailTemplates,
            $mailLocale,
        ));
    }

    /**
     * 未確認会員が存在する場合だけ確認メールを再送する
     *
     * @param  string $email      宛先メール
     * @param  string $mailLocale 文面 locale（訪問者 Cookie から解決した値）
     */
    public function resendToUnverifiedMember(string $email, string $mailLocale): void
    {
        if (! $this->emailVerification->isEnabled()) {
            return;
        }

        $user = User::query()
            ->where('email', mb_strtolower(trim($email)))
            ->first();

        if (
            $user === null
            || ! $user->isCustomer()
            || $user->hasVerifiedEmail()
        ) {
            return;
        }

        $this->send($user, $mailLocale);
    }
}
