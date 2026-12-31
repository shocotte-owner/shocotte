<?php

declare(strict_types=1);

namespace App\Http\Resources;

use App\Domain\PublicSite\Dto\PublicArticleData;
use App\Models\Article;
use App\Support\PublicArticleCategoryLabel;
use App\Support\PublicArticleTagLabel;
use Illuminate\Http\Request;

/**
 * 公開記事詳細（Next の Article = ArticleSummary + body と 1:1）
 *
 * @mixin Article
 */
class ArticleResource extends CamelCaseJsonResource
{
    /**
     * 公開記事詳細の 1 件を整形する。ArticleSummaryResource に body を加えた形で Next の `Article`
     * 型と 1:1。会員限定の出し分けは Controller 側で判定済みで、ここは整形のみを担う。
     *
     * @param  Request $request HTTP リクエスト.
     * @return array{
     *     id: int,
     *     title: string,
     *     slug: string,
     *     excerpt: string|null,
     *     body: string|null,
     *     visibility: string|null,
     *     published_at: string|null,
     *     category_label: string,
     *     tag_label: string,
     * }
     */
    public function toArray(Request $request): array
    {
        if ($this->resource instanceof PublicArticleData) {
            $summary = $this->resource->summary;

            return [
                'id' => $summary->id,
                'title' => $summary->title,
                'slug' => $summary->slug,
                'excerpt' => $summary->excerpt,
                'meta_title' => $this->resource->metaTitle,
                'meta_description' => $this->resource->metaDescription,
                'body' => $this->resource->body,
                'visibility' => $summary->visibility,
                'published_at' => $summary->publishedAt,
                'category_label' => $summary->categoryLabel,
                'tag_label' => $summary->tagLabel,
            ];
        }

        return [
            'id' => $this->id,
            'title' => $this->resolvedTranslatableString($this->title, $request) ?? '',
            'slug' => $this->slug,
            'excerpt' => $this->resolvedTranslatableString($this->excerpt, $request),
            'meta_title' => $this->resolvedTranslatableString($this->meta_title, $request),
            'meta_description' => $this->resolvedTranslatableString($this->meta_description, $request),
            'body' => $this->resolvedTranslatableString($this->body, $request),
            'visibility' => $this->visibility?->value,
            'published_at' => $this->published_at?->toIso8601String(),
            'category_label' => PublicArticleCategoryLabel::primaryForRequest($this->resource, $request),
            'tag_label' => PublicArticleTagLabel::primaryForRequest($this->resource, $request),
        ];
    }
}
