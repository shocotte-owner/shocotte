<?php

declare(strict_types=1);

namespace App\Notifications;

use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

/**
 * 本人用リカバリーコードがログインに使われたことの通知
 *
 * コード本文は載せない。キューには載せない。
 */
final class AdminTwoFactorRecoveryCodeUsedNotification extends Notification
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
            ->subject(__('mail.admin_two_factor.recovery_used_subject', [], $this->mailLocale))
            ->line(__('mail.admin_two_factor.recovery_used_line', [], $this->mailLocale));
    }
}
