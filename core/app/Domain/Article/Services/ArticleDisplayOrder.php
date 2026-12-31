<?php

declare(strict_types=1);

namespace App\Domain\Article\Services;

use App\Models\Article;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Collection;
use JsonException;

/**
 * 記事の公開表示順（sort_order と従来の公開日時順）
 */
final class ArticleDisplayOrder
{
    /**
     * 管理一覧・表示順編集の既定順を適用する
     *
     * 全件未指定時は従来の updated_at 降順。保存済み順があれば未指定は末尾へ置く。
     *
     * @param Builder<Article> $builder 記事クエリ
     */
    public static function applyToAdminQuery(Builder $builder): void
    {
        $builder
            ->orderByRaw('CASE WHEN sort_order IS NULL THEN 1 ELSE 0 END')
            ->orderBy('sort_order')
            ->orderByRaw('CASE WHEN sort_order IS NULL THEN updated_at END DESC')
            ->orderByDesc('id');
    }

    /**
     * 公開順を DB クエリへ適用する
     *
     * 未指定は先頭へ置き、その中では従来どおり published_at 降順＋id 降順。
     *
     * @param Builder<Article> $builder 記事クエリ
     */
    public static function applyToQuery(Builder $builder): void
    {
        $builder
            ->orderByRaw('CASE WHEN sort_order IS NULL THEN 0 ELSE 1 END')
            ->orderByRaw('CASE WHEN sort_order IS NULL THEN published_at END DESC')
            ->orderByRaw('CASE WHEN sort_order IS NULL THEN id END DESC')
            ->orderBy('sort_order')
            ->orderByDesc('published_at')
            ->orderByDesc('id');
    }

    /**
     * ID と保存順だけから競合検知用 revision を作る
     *
     * @param Collection<int, Article> $articles 記事
     *
     * @throws JsonException JSON 生成失敗時
     */
    public static function revision(Collection $articles): string
    {
        $state = $articles
            ->sortBy('id')
            ->map(static fn (Article $article): array => [
                (int) $article->id,
                $article->sort_order,
            ])
            ->values()
            ->all();

        return hash('sha256', json_encode($state, JSON_THROW_ON_ERROR));
    }
}
