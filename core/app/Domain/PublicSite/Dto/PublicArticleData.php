<?php

declare(strict_types=1);

namespace App\Domain\PublicSite\Dto;

/**
 * 公開記事詳細の出力データ
 */
final readonly class PublicArticleData
{
    /**
     * @param PublicArticleSummaryData $summary         一覧と同じ要約（ラベル含む）
     * @param string|null              $metaTitle       Meta title
     * @param string|null              $metaDescription Meta description
     * @param string|null              $body            本文
     */
    public function __construct(
        public PublicArticleSummaryData $summary,
        public ?string $metaTitle,
        public ?string $metaDescription,
        public ?string $body,
    ) {}
}
