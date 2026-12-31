<?php

declare(strict_types=1);

namespace App\Http\Resources;

use App\Models\Article;
use App\Support\ContentOptimisticLock;
use Illuminate\Http\Request;

/**
 * 管理: 記事の出力（一覧・詳細・作成/更新の共通）
 *
 * 一覧はカラム選択のため body/excerpt/関連を含まない（whenHas/whenLoaded で自動的に省略）。
 * 詳細はフルモデル＋関連ロードで body/excerpt/category_ids/tag_ids を含む
 *
 * @mixin Article
 */
class AdminArticleResource extends CamelCaseJsonResource
{
    /**
     * 記事 1 件を整形する（一覧・詳細・作成/更新で共通）。一覧は body/excerpt を select せず関連も
     * eager load しないため whenHas/whenLoaded がキーを省き、詳細はフルモデル＋関連ロードで全項目を
     * 含む。関連はフォームの初期選択に使うため ID 配列へ畳む。
     *
     * @param  Request $request HTTP リクエスト.
     * @return array{
     *     id: int,
     *     title: string|array<string, string>|null,
     *     slug: string,
     *     status: string|null,
     *     visibility: string|null,
     *     published_at: string|null,
     *     updated_at: string|null,
     *     excerpt: mixed,
     *     body: mixed,
     *     category_ids: mixed,
     *     tag_ids: mixed,
     *     category_labels: mixed,
     *     tag_labels: mixed,
     * }
     */
    public function toArray(Request $request): array
    {
        $isListRow = ! array_key_exists('body', $this->resource->getAttributes());

        return [
            'id' => $this->id,
            'title' => $isListRow
                ? $this->translatablePrimaryString($this->title)
                : $this->translatableWireValue($this->title),
            'slug' => $this->slug,
            'status' => $this->status?->value,
            'visibility' => $this->visibility?->value,
            'published_at' => $this->published_at?->toIso8601String(),
            'updated_at' => ContentOptimisticLock::toWire($this->updated_at),
            'excerpt' => $this->whenHas(
                'excerpt',
                $this->translatableWireValue($this->excerpt),
            ),
            'meta_title' => $this->whenHas(
                'meta_title',
                $this->translatableWireValue($this->meta_title),
            ),
            'meta_description' => $this->whenHas(
                'meta_description',
                $this->translatableWireValue($this->meta_description),
            ),
            'body' => $this->whenHas(
                'body',
                $this->translatableWireValue($this->body),
            ),
            'category_ids' => $this->whenLoaded('categories', fn () => $this->categories->pluck('id')),
            'tag_ids' => $this->whenLoaded('tags', fn () => $this->tags->pluck('id')),
            'category_labels' => $this->whenLoaded(
                'categories',
                fn () => $this->categories
                    ->map(fn ($category) => $this->translatableAdminLocaleString($category->name))
                    ->values(),
            ),
            'tag_labels' => $this->whenLoaded(
                'tags',
                fn () => $this->tags
                    ->map(fn ($tag) => $this->translatableAdminLocaleString($tag->name))
                    ->values(),
            ),
        ];
    }
}
