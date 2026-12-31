<?php

declare(strict_types=1);

namespace App\Domain\PublicSite\Dto;

use App\Domain\PublicSite\Enums\TopPageMode;

/**
 * TOP ページ解決結果（内部ドメイン用。API 出力は Resource 経由）
 */
final readonly class TopPageContent
{
    /**
     * @param  TopPageMode                $mode            表示モード
     * @param  string                     $siteName        サイト名
     * @param  string|null                $siteDescription サイト説明（サイト情報）
     * @param  string|null                $metaTitle       TOP 専用 meta title（sections モード）
     * @param  string|null                $metaDescription TOP 専用 meta description（sections モード）
     * @param  PublicPageData|null        $page            固定ページ（page モード）
     * @param  PaginatedArticlesData|null $articles        記事一覧（articles セクションがあるとき）
     * @param  list<TopSection>           $sections        TOP セクション列
     */
    public function __construct(
        public TopPageMode $mode,
        public string $siteName,
        public ?string $siteDescription = null,
        public ?string $metaTitle = null,
        public ?string $metaDescription = null,
        public ?PublicPageData $page = null,
        public ?PaginatedArticlesData $articles = null,
        public array $sections = [],
    ) {}
}
