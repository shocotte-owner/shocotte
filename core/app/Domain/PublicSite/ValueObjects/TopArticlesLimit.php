<?php

declare(strict_types=1);

namespace App\Domain\PublicSite\ValueObjects;

/**
 * TOP の articles セクション表示件数
 */
final class TopArticlesLimit
{
    public const int DEFAULT = 20;

    public const int MIN = 1;

    public const int MAX = 100;

    /**
     * 範囲内へ正規化する（不正・未指定は既定）
     *
     * @param integer|null $value 件数
     */
    public static function normalize(?int $value): int
    {
        if ($value !== null && self::isInRange($value)) {
            return $value;
        }

        return self::DEFAULT;
    }

    /**
     * Wire 値を件数へ。不正なら null
     *
     * @param mixed $raw Wire の limit
     */
    public static function tryFromWire(mixed $raw): ?int
    {
        if (! is_int($raw) && ! (is_string($raw) && ctype_digit($raw))) {
            return null;
        }

        $value = (int) $raw;

        return self::isInRange($value) ? $value : null;
    }

    /**
     * 許容範囲か
     *
     * @param integer $value 件数
     */
    public static function isInRange(int $value): bool
    {
        return $value >= self::MIN && $value <= self::MAX;
    }
}
