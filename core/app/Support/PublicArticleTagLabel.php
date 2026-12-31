<?php

declare(strict_types=1);

namespace App\Support;

use App\Models\Article;
use Illuminate\Http\Request;

/**
 * 公開記事のタグ表示ラベル解決
 */
final class PublicArticleTagLabel
{
    /**
     * バッジ表示用の代表タグ名（複数時は解決後名称の natural sort 先頭。未設定は空文字）
     *
     * @param Article $article       記事（tags が load 済みであること）
     * @param string  $visitorLocale 訪問者 locale
     */
    public static function primary(Article $article, string $visitorLocale): string
    {
        return PublicArticleTaxonomyLabel::primary($article, 'tags', $visitorLocale);
    }

    /**
     * HTTP リクエストの訪問者 locale で代表タグ名を解決する
     *
     * @param Article $article 記事（tags が load 済みであること）
     * @param Request $request HTTP リクエスト
     */
    public static function primaryForRequest(Article $article, Request $request): string
    {
        return PublicArticleTaxonomyLabel::primaryForRequest($article, 'tags', $request);
    }
}
