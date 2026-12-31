<?php

declare(strict_types=1);

namespace App\Http\Resources;

use App\Domain\PublicSite\Dto\PublicArticleSummaryData;
use App\Models\Article;
use App\Support\PublicArticleCategoryLabel;
use App\Support\PublicArticleTagLabel;
use Illuminate\Http\Request;

/**
 * 公開記事一覧の 1 件（Next の ArticleSummary と 1:1）
 *
 * @mixin Article
 */
class ArticleSummaryResource extends CamelCaseJsonResource
{
    /**
     * 公開記事一覧の 1 件を整形する。カード表示に必要な要約項目だけに絞り、本文（body）は返さない
     * （詳細は ArticleResource を使う）。
     *
     * @param  Request $request HTTP リクエスト.
     * @return array{
     *     id: int,
     *     title: string,
     *     slug: string,
     *     excerpt: string|null,
     *     visibility: string|null,
     *     published_at: string|null,
     *     category_label: string,
     *     tag_label: string,
     * }
     */
    public function toArray(Request $request): array
    {
        if ($this->resource instanceof PublicArticleSummaryData) {
            return [
                'id' => $this->resource->id,
                'title' => $this->resource->title,
                'slug' => $this->resource->slug,
                'excerpt' => $this->resource->excerpt,
                'visibility' => $this->resource->visibility,
                'published_at' => $this->resource->publishedAt,
                'category_label' => $this->resource->categoryLabel,
                'tag_label' => $this->resource->tagLabel,
            ];
        }

        return [
            'id' => $this->id,
            'title' => $this->resolvedTranslatableString($this->title, $request) ?? '',
            'slug' => $this->slug,
            'excerpt' => $this->resolvedTranslatableString($this->excerpt, $request),
            'visibility' => $this->visibility?->value,
            'published_at' => $this->published_at?->toIso8601String(),
            'category_label' => PublicArticleCategoryLabel::primaryForRequest($this->resource, $request),
            'tag_label' => PublicArticleTagLabel::primaryForRequest($this->resource, $request),
        ];
    }
}
