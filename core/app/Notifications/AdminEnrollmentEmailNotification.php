<?php

declare(strict_types=1);

namespace App\Notifications;

use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

/**
 * 管理画面の初回登録前に送る本人確認コード
 *
 * 同期送信する。会員向けの確認メールは使わない。
 */
final class AdminEnrollmentEmailNotification extends Notification
{
    /**
     * @param  string  $mailLocale 文面の locale
     * @param  string  $code       確認コード。6 桁
     * @param  integer $minutes    コードの有効分
     */
    public function __construct(
        private readonly string $mailLocale,
        public readonly string $code,
        private readonly int $minutes,
    ) {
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
            ->subject(__('mail.admin_two_factor.enrollment_code_subject', [], $this->mailLocale))
            ->line(__('mail.admin_two_factor.enrollment_code_line', [
                'code' => $this->code,
                'minutes' => $this->minutes,
            ], $this->mailLocale));
    }
}
