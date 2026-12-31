<?php

declare(strict_types=1);

namespace App\Notifications;

use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

/** 本人用セキュリティ操作を秘密情報なしで通知する */
final class AdminSecurityChangedNotification extends Notification
{
    /**
     * @param string $mailLocale 文面の言語
     * @param string $notice     通知種別
     */
    public function __construct(private readonly string $mailLocale, private readonly string $notice)
    {
        $this->locale = $mailLocale;
    }

    /**
     * @param object $notifiable 本人
     * @return list<string>
     */
    public function via(object $notifiable): array
    {
        return ['mail'];
    }

    /**
     * @param object $notifiable 本人
     */
    public function toMail(object $notifiable): MailMessage
    {
        $key = match ($this->notice) {
            'enrolled' => 'enrolled',
            'reset' => 'reset',
            'restored' => 'restored',
            'recoveryUsed' => 'security_recovery_used',
            default => 'regenerated',
        };

        return (new MailMessage)->subject(__('mail.admin_two_factor.'.$key.'_subject', [], $this->mailLocale))
            ->line(__('mail.admin_two_factor.'.$key.'_line', [], $this->mailLocale));
    }
}
