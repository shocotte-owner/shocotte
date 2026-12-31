<?php

declare(strict_types=1);

namespace App\Support;

/**
 * 製品同梱テーマ識別子（web/scripts/theme-registry/builtin-slugs.ts と整合）
 * 現時点は default / journal のみ
 */
final class ThemeBuiltinSlugs
{
    /** @var list<string> */
    public const array SLUGS = [
        'default',
        'journal',
    ];

    /**
     * 同梱テーマ識別子か
     *
     * @param  string $slug テーマ識別子
     */
    public static function isBuiltin(string $slug): bool
    {
        return in_array($slug, self::SLUGS, true);
    }
}
