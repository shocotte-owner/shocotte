<?php

declare(strict_types=1);

namespace App\Notifications;

use App\Domain\Mail\Resolvers\TransactionalMailTemplateResolver;
use App\Domain\Member\Builders\MemberPasswordResetUrl;
use App\Mail\TransactionalMail;
use App\Models\User;
use Illuminate\Bus\Queueable;
use Illuminate\Notifications\Notification;

/**
 * 会員向けパスワード再設定（CMS 管理可能な HTML メール）
 */
final class MemberPasswordResetNotification extends Notification
{
    use Queueable;

    /**
     * @param string                            $token      リセットトークン
     * @param TransactionalMailTemplateResolver $resolver   メールテンプレート解決
     * @param string                            $mailLocale 文面 locale
     */
    public function __construct(
        public string $token,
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
     * パスワード再設定メール
     *
     * @param  object $notifiable 通知先
     */
    public function toMail(object $notifiable): TransactionalMail
    {
        assert($notifiable instanceof User);

        $email = $notifiable->getEmailForPasswordReset();
        $resetUrl = MemberPasswordResetUrl::for($notifiable, $this->token);
        $resolved = $this->resolver->passwordReset($resetUrl, $email, $this->mailLocale);

        return (new TransactionalMail($resolved))->to($email);
    }
}
