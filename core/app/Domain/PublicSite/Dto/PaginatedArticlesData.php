<?php

declare(strict_types=1);

namespace App\Domain\PublicSite\Dto;

/**
 * 公開記事一覧とページネーション情報
 */
final readonly class PaginatedArticlesData
{
    /**
     * @param array<string, mixed>           $pagination ページネーション情報
     * @param list<PublicArticleSummaryData> $items      記事一覧
     */
    public function __construct(
        public array $pagination,
        public array $items,
    ) {}
}
