<?php

declare(strict_types=1);

namespace App\Domain\Page\Dto;

/**
 * 公開向け 404 専用ページ（訪問者 locale で解決済み）
 */
final readonly class NotFoundPagePublicResult
{
    /**
     * @param string      $title 見出し
     * @param string|null $body  本文 HTML
     */
    public function __construct(
        public string $title,
        public ?string $body,
    ) {}
}
