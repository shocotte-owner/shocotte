<?php

declare(strict_types=1);

namespace App\Notifications;

use App\Domain\Mail\Resolvers\TransactionalMailTemplateResolver;
use App\Domain\Member\Builders\MemberEmailVerificationUrl;
use App\Mail\TransactionalMail;
use App\Models\User;
use Illuminate\Bus\Queueable;
use Illuminate\Notifications\Notification;

/**
 * 会員向けメールアドレス確認（CMS 管理可能な HTML メール）
 */
final class MemberVerifyEmailNotification extends Notification
{
    use Queueable;

    /**
     * @param TransactionalMailTemplateResolver $resolver   メールテンプレート解決
     * @param string                            $mailLocale 文面 locale
     */
    public function __construct(
        private readonly TransactionalMailTemplateResolver $resolver,
        private readonly string $mailLocale,
    ) {}

    /**
     * @param  object $notifiable 通知先
     * @return list<string>
     */
    public function via(object $notifiable): array
    {
        return ['mail'];
    }

    /**
     * 確認メール
     *
     * @param  object $notifiable 通知先
     */
    public function toMail(object $notifiable): TransactionalMail
    {
        assert($notifiable instanceof User);

        $email = $notifiable->getEmailForVerification();
        $verifyUrl = MemberEmailVerificationUrl::for($notifiable);
        $resolved = $this->resolver
            ->emailVerification($verifyUrl, $email, $this->mailLocale);

        return (new TransactionalMail($resolved))->to($email);
    }
}
