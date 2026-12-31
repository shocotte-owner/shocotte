<?php

declare(strict_types=1);

namespace App\Domain\Mail\Actions;

use App\Domain\Mail\Dto\MailPreviewInput;
use App\Domain\Mail\Services\TransactionalMailPreviewService;
use Throwable;

/**
 * メールアドレス確認メールプレビュー
 */
final readonly class PreviewEmailVerificationMailAction
{
    /**
     * @param TransactionalMailPreviewService $service プレビュー生成
     */
    public function __construct(private TransactionalMailPreviewService $service) {}

    /**
     * @param MailPreviewInput $input プレビュー入力
     *
     * @throws Throwable 失敗した場合.
     */
    public function execute(MailPreviewInput $input): string
    {
        return $this->service->emailVerificationHtml($input->settings, $input->previewLocale);
    }
}
