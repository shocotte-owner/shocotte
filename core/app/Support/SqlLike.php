<?php

declare(strict_types=1);

namespace App\Support;

/** SQL LIKE 用のエスケープとパターン組み立て */
final class SqlLike
{
    /**
     * LIKE 特殊文字をエスケープする
     *
     * @param  string $value 元文字列
     */
    public static function escape(string $value): string
    {
        return addcslashes($value, '%_\\');
    }

    /**
     * 部分一致パターン（%value%）を返す
     *
     * @param  string $value 元文字列
     */
    public static function contains(string $value): string
    {
        return '%'.self::escape($value).'%';
    }

    /**
     * 前方一致パターン（value%）を返す
     *
     * @param  string $value 元文字列
     */
    public static function prefix(string $value): string
    {
        return self::escape($value).'%';
    }
}
