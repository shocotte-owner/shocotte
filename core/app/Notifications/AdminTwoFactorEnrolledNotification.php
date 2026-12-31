<?php

declare(strict_types=1);

namespace App\Notifications;

use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

/**
 * TOTP の初回登録が完了したことの通知
 *
 * 秘密鍵とリカバリーコードは載せない。キューには載せない。
 */
final class AdminTwoFactorEnrolledNotification extends Notification
{
    /**
     * @param  string $mailLocale 文面の locale
     */
    public function __construct(private readonly string $mailLocale)
    {
        $this->locale = $mailLocale;
    }

    /**
     * @param  object $notifiable 通知先
     * @return list<string>
     */
    public function via(object $notifiable): array
    {
        return ['mail'];
    }

    /**
     * @param  object $notifiable 通知先
     */
    public function toMail(object $notifiable): MailMessage
    {
        return (new MailMessage)
            ->subject(__('mail.admin_two_factor.enrolled_subject', [], $this->mailLocale))
            ->line(__('mail.admin_two_factor.enrolled_line', [], $this->mailLocale));
    }
}
