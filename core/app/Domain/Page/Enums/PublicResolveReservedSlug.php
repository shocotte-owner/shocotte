<?php

declare(strict_types=1);

namespace App\Domain\Page\Enums;

use App\Support\PublicLocale;

/**
 * 公開第1セグメント／プロキシ経路と衝突する予約 slug（親 articles は別扱い）
 *
 * articles は本 enum に含めず、割当禁止側だけ別途足す
 */
enum PublicResolveReservedSlug: string
{
    case Admin = 'admin';
    case Member = 'member';
    case Forms = 'forms';
    case Shop = 'shop';
    case Api = 'api';
    case Resolve = 'resolve';
    case Storage = 'storage';
    case Sanctum = 'sanctum';
    case Mcp = 'mcp';
    case Oauth = 'oauth';
    case Next = '_next';

    /**
     * 汎用 resolve を即 404 にする予約 slug か
     *
     * articles は含めない（親 Page があれば articles_hub として解決する）
     *
     * @param string $slug URL slug
     */
    public static function blocksResolve(string $slug): bool
    {
        if (NotFoundPage::isReservedSlug($slug)) {
            return true;
        }

        $normalized = strtolower($slug);

        foreach (self::cases() as $case) {
            if ($normalized === $case->value) {
                return true;
            }
        }

        return false;
    }

    /**
     * ハブ・通常・フォームの slug に使えない予約語（親 articles・辞書 locale コードを含む）
     *
     * @return list<string>
     */
    public static function forbiddenForAssignableSlug(): array
    {
        $values = array_map(
            static fn (self $case): string => $case->value,
            self::cases(),
        );
        $values[] = ArticlesParentPage::Slug;
        $values[] = NotFoundPage::Slug;
        foreach (PublicLocale::availableCodes() as $code) {
            $values[] = $code;
        }

        return array_values(array_unique($values));
    }
}
