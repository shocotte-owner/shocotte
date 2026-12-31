<?php

declare(strict_types=1);

namespace App\Support;

use App\Models\Article;
use Illuminate\Http\Request;

/**
 * 公開記事のカテゴリ表示ラベル解決
 */
final class PublicArticleCategoryLabel
{
    /**
     * バッジ表示用の代表カテゴリ名（複数時は解決後名称の natural sort 先頭。未設定は空文字）
     *
     * @param Article $article       記事（categories が load 済みであること）
     * @param string  $visitorLocale 訪問者 locale
     */
    public static function primary(Article $article, string $visitorLocale): string
    {
        return PublicArticleTaxonomyLabel::primary($article, 'categories', $visitorLocale);
    }

    /**
     * HTTP リクエストの訪問者 locale で代表カテゴリ名を解決する
     *
     * @param Article $article 記事（categories が load 済みであること）
     * @param Request $request HTTP リクエスト
     */
    public static function primaryForRequest(Article $article, Request $request): string
    {
        return PublicArticleTaxonomyLabel::primaryForRequest($article, 'categories', $request);
    }
}
