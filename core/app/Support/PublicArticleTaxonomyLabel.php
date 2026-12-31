<?php

declare(strict_types=1);

namespace App\Support;

use App\Models\Article;
use App\Models\Category;
use App\Models\Tag;
use Illuminate\Http\Request;
use Illuminate\Support\Collection;

/**
 * 公開記事のタクソノミー表示ラベル解決
 */
final class PublicArticleTaxonomyLabel
{
    /**
     * バッジ表示用の代表名（複数時は解決後名称の natural sort 先頭。未 load・未設定は空文字）
     *
     * @param Article $article       記事
     * @param string  $relation      Relation name（categories または tags）
     * @param string  $visitorLocale 訪問者 locale
     */
    public static function primary(
        Article $article,
        string $relation,
        string $visitorLocale,
    ): string {
        if (! $article->relationLoaded($relation)) {
            return '';
        }

        $terms = $article->getRelation($relation);
        if (! $terms instanceof Collection) {
            return '';
        }

        $term = $terms->sortBy(
            static fn (Category|Tag $term): string => TranslatableAttributeWire::resolveForVisitorLocale(
                $term->name,
                $visitorLocale,
            ) ?? '',
            SORT_NATURAL,
        )->first();

        if ($term === null) {
            return '';
        }

        return TranslatableAttributeWire::resolveForVisitorLocale($term->name, $visitorLocale) ?? '';
    }

    /**
     * HTTP リクエストの訪問者 locale で代表名を解決する
     *
     * @param Article $article  記事
     * @param string  $relation Relation name（categories または tags）
     * @param Request $request  HTTP リクエスト
     */
    public static function primaryForRequest(
        Article $article,
        string $relation,
        Request $request,
    ): string {
        $visitorLocale = TranslatableAttributeWire::resolveVisitorLocaleFromRequest($request);

        return self::primary($article, $relation, $visitorLocale);
    }
}
