<?php

declare(strict_types=1);

namespace App\Domain\Page\Enums;

/**
 * 親の記事一覧固定ページの識別
 *
 * page_type=articles かつ slug=articles はサイト全体で 0 件または 1 件のみ。削除不可・絞り込みなし
 */
final class ArticlesParentPage
{
    public const string Slug = 'articles';

    public const string PageType = 'articles';

    /**
     * 親一覧の slug か（大文字小文字を区別しない）
     *
     * @param string $slug ページ slug
     */
    public static function isParentSlug(string $slug): bool
    {
        return strtolower($slug) === self::Slug;
    }

    /**
     * 親の記事一覧 Page か
     *
     * @param string $pageType Page type
     * @param string $slug     Page slug
     */
    public static function matches(string $pageType, string $slug): bool
    {
        return $pageType === self::PageType && self::isParentSlug($slug);
    }
}
