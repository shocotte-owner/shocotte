<?php

declare(strict_types=1);

namespace App\Domain\Mail\Dto;

/**
 * トランザクションメールプレビュー入力
 */
final readonly class MailPreviewInput
{
    /**
     * @param array<string, string|null> $settings      Wire形式の設定値
     * @param string|null                $formTitle     フォームタイトル
     * @param string|null                $pageFooter    ページ末尾上書き
     * @param string|null                $previewLocale プレビュー表示 locale
     */
    public function __construct(
        public array $settings,
        public ?string $formTitle = null,
        public ?string $pageFooter = null,
        public ?string $previewLocale = null,
    ) {}
}
