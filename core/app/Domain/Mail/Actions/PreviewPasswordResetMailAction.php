<?php

declare(strict_types=1);

namespace App\Domain\Mail\Actions;

use App\Domain\Mail\Dto\MailPreviewInput;
use App\Domain\Mail\Services\TransactionalMailPreviewService;
use Throwable;

/**
 * パスワード再設定メールプレビュー
 */
final readonly class PreviewPasswordResetMailAction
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
        return $this->service->passwordResetHtml($input->settings, $input->previewLocale);
    }
}
