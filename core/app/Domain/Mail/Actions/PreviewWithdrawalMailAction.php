<?php

declare(strict_types=1);

namespace App\Domain\Mail\Actions;

use App\Domain\Mail\Dto\MailPreviewInput;
use App\Domain\Mail\Services\TransactionalMailPreviewService;
use Throwable;

/**
 * 会員退会完了メールプレビュー
 */
final readonly class PreviewWithdrawalMailAction
{
    /**
     * @param TransactionalMailPreviewService $service プレビュー生成
     */
    public function __construct(private TransactionalMailPreviewService $service) {}

    /**
     * @param MailPreviewInput $input プレビュー入力
     *
     * @throws Throwable プレビュー HTML の描画に失敗した場合
     */
    public function execute(MailPreviewInput $input): string
    {
        return $this->service->withdrawalHtml($input->settings, $input->previewLocale);
    }
}
