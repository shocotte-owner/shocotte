<?php

declare(strict_types=1);

namespace App\Domain\PublicSite\Services;

use App\Domain\Locale\Services\TranslatableContentService;
use App\Domain\PublicSite\Dto\PaginatedArticlesData;
use App\Domain\PublicSite\Dto\PublicArticleData;
use App\Domain\PublicSite\Dto\PublicArticleSummaryData;
use App\Domain\PublicSite\Dto\PublicPageData;
use App\Domain\PublicSite\Dto\PublicStaticPageExtras;
use App\Models\Article;
use App\Models\Page;
use App\Support\ApiCase;
use App\Support\PublicArticleCategoryLabel;
use App\Support\PublicArticleTagLabel;
use Illuminate\Pagination\LengthAwarePaginator;

/**
 * Eloquent読取結果を公開サイトDTOへ投影する
 */
final class PublicContentDataMapper
{
    /**
     * @param TranslatableContentService $translatableContent Translatable 解決
     */
    public function __construct(
        private TranslatableContentService $translatableContent,
    ) {}

    /**
     * @param Page   $page          固定ページ
     * @param string $visitorLocale 訪問者 locale
     */
    public function page(Page $page, string $visitorLocale): PublicPageData
    {
        return new PublicPageData(
            title: $this->translatableContent->resolveString($page->title, $visitorLocale) ?? '',
            slug: $page->slug,
            extras: new PublicStaticPageExtras(
                eyebrow: $this->translatableContent->resolveString($page->eyebrow, $visitorLocale),
                lead: $this->translatableContent->resolveString($page->lead, $visitorLocale),
                heroMediaUrl: $this->heroMediaPublicUrl($page),
                ctaLabel: $this->translatableContent->resolveString($page->cta_label, $visitorLocale),
                ctaHref: $this->nullableTrimmedString($page->cta_href),
            ),
            body: $this->translatableContent->resolveString($page->body, $visitorLocale),
            metaTitle: $this->translatableContent->resolveString($page->meta_title, $visitorLocale),
            metaDescription: $this->translatableContent->resolveString($page->meta_description, $visitorLocale),
            visibility: $page->visibility->value,
            publishedAt: $page->published_at?->toIso8601String(),
        );
    }

    /**
     * ヒーロー画像の公開 URL（無ければ null）
     *
     * @param Page $page 固定ページ
     */
    private function heroMediaPublicUrl(Page $page): ?string
    {
        $media = $page->relationLoaded('heroMedia')
            ? $page->heroMedia
            : $page->heroMedia()->first();
        if ($media === null || $media->path === '') {
            return null;
        }

        return '/storage/'.$media->path;
    }

    /**
     * 空文字を null にする
     *
     * @param string|null $value 生文字列
     */
    private function nullableTrimmedString(?string $value): ?string
    {
        if ($value === null) {
            return null;
        }

        $trimmed = trim($value);

        return $trimmed === '' ? null : $trimmed;
    }

    /**
     * @param Article $article       記事
     * @param string  $visitorLocale 訪問者 locale
     */
    public function article(Article $article, string $visitorLocale): PublicArticleData
    {
        return new PublicArticleData(
            summary: $this->articleSummary($article, $visitorLocale),
            metaTitle: $this->translatableContent->resolveString($article->meta_title, $visitorLocale),
            metaDescription: $this->translatableContent->resolveString($article->meta_description, $visitorLocale),
            body: $this->translatableContent->resolveString($article->body, $visitorLocale),
        );
    }

    /**
     * @param LengthAwarePaginator<int, Article> $articles      記事一覧
     * @param string                             $visitorLocale 訪問者 locale
     */
    public function articles(
        LengthAwarePaginator $articles,
        string $visitorLocale,
    ): PaginatedArticlesData {
        $pagination = ApiCase::paginatorToArray($articles);
        unset($pagination['data']);

        $items = array_map(
            fn (Article $article): PublicArticleSummaryData => $this->articleSummary($article, $visitorLocale),
            $articles->items(),
        );

        return new PaginatedArticlesData($pagination, array_values($items));
    }

    /**
     * @param Article $article       記事
     * @param string  $visitorLocale 訪問者 locale
     */
    private function articleSummary(Article $article, string $visitorLocale): PublicArticleSummaryData
    {
        return new PublicArticleSummaryData(
            id: $article->id,
            title: $this->translatableContent->resolveString($article->title, $visitorLocale) ?? '',
            slug: $article->slug,
            excerpt: $this->translatableContent->resolveString($article->excerpt, $visitorLocale),
            visibility: $article->visibility?->value,
            publishedAt: $article->published_at?->toIso8601String(),
            categoryLabel: PublicArticleCategoryLabel::primary($article, $visitorLocale),
            tagLabel: PublicArticleTagLabel::primary($article, $visitorLocale),
        );
    }
}
