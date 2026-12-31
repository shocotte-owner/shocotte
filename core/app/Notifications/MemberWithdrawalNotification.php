<?php

declare(strict_types=1);

namespace App\Notifications;

use App\Domain\Mail\Resolvers\TransactionalMailTemplateResolver;
use App\Mail\TransactionalMail;
use Illuminate\Bus\Queueable;
use Illuminate\Notifications\Notification;

/**
 * 会員向け退会完了メール（CMS 管理可能な HTML メール）
 */
final class MemberWithdrawalNotification extends Notification
{
    use Queueable;

    /**
     * @param  string                            $email      退会前の宛先メール
     * @param  string                            $name       退会前の表示名
     * @param  TransactionalMailTemplateResolver $resolver   メールテンプレート解決
     * @param  string                            $mailLocale 文面 locale
     */
    public function __construct(
        private readonly string $email,
        private readonly string $name,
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
     * 退会完了メール
     *
     * @param  object $notifiable 通知先
     */
    public function toMail(object $notifiable): TransactionalMail
    {
        $resolved = $this->resolver->withdrawal($this->email, $this->name, $this->mailLocale);

        return (new TransactionalMail($resolved))->to($this->email);
    }
}
