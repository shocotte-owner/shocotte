<?php

declare(strict_types=1);

namespace App\Mail;

use App\Domain\Mail\Dto\ResolvedTransactionalMail;
use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

/**
 * 公開フォーム送信後の入力者向け確認メール
 */
final class FormSubmissionConfirmationMail extends Mailable
{
    use Queueable;
    use SerializesModels;

    /**
     * @param  ResolvedTransactionalMail $mail 解決済み文面
     */
    public function __construct(
        public ResolvedTransactionalMail $mail,
    ) {}

    /**
     * メールエンベロープ
     */
    public function envelope(): Envelope
    {
        return new Envelope(
            subject: $this->mail->subject,
        );
    }

    /**
     * メール本文
     */
    public function content(): Content
    {
        return new Content(
            html: 'mail.layouts.transactional',
            text: 'mail.layouts.transactional-plain',
            with: [
                'mail' => $this->mail,
            ],
        );
    }
}
