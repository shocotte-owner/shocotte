<?php

declare(strict_types=1);

namespace App\Domain\Page\Enums;

/**
 * 404 専用固定ページの識別
 *
 * page_type=not_found かつ固定 slug はサイト全体で 0 件または 1 件のみ。
 * 通常の pages CRUD・一覧・resolve・sitemap の対象外
 */
final class NotFoundPage
{
    public const string Slug = 'cms-not-found';

    public const string PageType = 'not_found';

    /**
     * 404 専用の slug か（大文字小文字を区別しない）
     *
     * @param string $slug ページ slug
     */
    public static function isReservedSlug(string $slug): bool
    {
        return strtolower($slug) === self::Slug;
    }

    /**
     * 404 専用 Page か
     *
     * @param string $pageType Page type
     * @param string $slug     Page slug
     */
    public static function matches(string $pageType, string $slug): bool
    {
        return $pageType === self::PageType && self::isReservedSlug($slug);
    }
}
