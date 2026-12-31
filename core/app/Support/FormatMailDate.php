<?php

declare(strict_types=1);

namespace App\Support;

use Carbon\CarbonImmutable;

/**
 * メール文面用の日付表示（mailLocale）
 */
final class FormatMailDate
{
    /**
     * YYYY-MM-DD を mailLocale の日付表記にする
     *
     * 保存・API の生値契約は変えない。不正な文字列はそのまま返す。
     *
     * @param  string $ymd        YYYY-MM-DD
     * @param  string $mailLocale 文面 locale
     */
    public static function fromYmd(string $ymd, string $mailLocale): string
    {
        $trimmed = trim($ymd);
        if (preg_match('/^(\d{4})-(\d{2})-(\d{2})$/', $trimmed, $matched) !== 1) {
            return $trimmed;
        }

        $parsed = CarbonImmutable::create(
            (int) $matched[1],
            (int) $matched[2],
            (int) $matched[3],
            0,
            0,
            0,
            'UTC',
        );
        if ($parsed === null || $parsed->format('Y-m-d') !== $trimmed) {
            return $trimmed;
        }

        $localized = $parsed->locale(self::normalizeLocale($mailLocale));
        if (! $localized instanceof CarbonImmutable) {
            return $trimmed;
        }

        return $localized->isoFormat('L');
    }

    /**
     * locale タグの短い正規化
     *
     * @param  string $locale Locale コード
     */
    private static function normalizeLocale(string $locale): string
    {
        $trimmed = str_replace('_', '-', trim($locale));

        return $trimmed === '' ? 'en' : $trimmed;
    }
}
