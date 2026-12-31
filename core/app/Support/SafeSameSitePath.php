<?php

declare(strict_types=1);

namespace App\Support;

/**
 * オープンリダイレクトを防ぐ同一サイト内パス
 *
 * `/` 始まりのパス・クエリ・ハッシュのみ。スキーム付き・プロトコル相対・
 * バックスラッシュ・制御文字・先頭のエンコードされた区切りは捨てる
 */
final class SafeSameSitePath
{
    private const string SAFE_ORIGIN = 'https://shocotte.invalid';

    /**
     * 同一サイト内のパスだけを返す。不適なら null
     *
     * @param  mixed $raw クエリ値など
     */
    public static function tryFrom(mixed $raw): ?string
    {
        if (! is_string($raw)) {
            return null;
        }

        $trimmed = trim($raw);
        if ($trimmed === '') {
            return null;
        }

        if (self::hasUnsafeCharacters($trimmed) || ! self::isAbsoluteSlashPath($trimmed)) {
            return null;
        }

        if (self::hasMalformedPercentEncoding($trimmed)) {
            return null;
        }

        if (self::hasObfuscatedLeadingSlash(self::pathBeforeQueryOrHash($trimmed))) {
            return null;
        }

        return self::toSameOriginLocation($trimmed);
    }

    /**
     * 制御文字とバックスラッシュを含むか
     *
     * @param  string $value 判定する文字列
     */
    private static function hasUnsafeCharacters(string $value): bool
    {
        return preg_match('/[\x00-\x1F\x7F\\\\]/', $value) === 1;
    }

    /**
     * 先頭が単一 `/` の相対パスか（プロトコル相対 `//` は不可）
     *
     * @param  string $value 判定する文字列
     */
    private static function isAbsoluteSlashPath(string $value): bool
    {
        return str_starts_with($value, '/') && ! str_starts_with($value, '//');
    }

    /**
     * `?` / `#` より前のパス部分
     *
     * @param  string $value スラッシュ始まりの候補
     */
    private static function pathBeforeQueryOrHash(string $value): string
    {
        $offset = strcspn($value, '?#');

        return $offset === strlen($value) ? $value : substr($value, 0, $offset);
    }

    /**
     * 先頭 `/` の直後がエンコードされた `/` または `\` か
     *
     * @param  string $path クエリ・ハッシュを除いたパス
     */
    private static function hasObfuscatedLeadingSlash(string $path): bool
    {
        return preg_match('#^/%(?:25)*(?:2[fF]|5[cC])#', $path) === 1;
    }

    /**
     * `%` のあとに 2 桁 hex が無い（`%25` は合法）
     *
     * @param  string $value 判定する文字列
     */
    private static function hasMalformedPercentEncoding(string $value): bool
    {
        return preg_match('/%(?![0-9A-Fa-f]{2})/', $value) === 1;
    }

    /**
     * ダミー origin 上で同一サイトのパスとして解釈できるか
     *
     * @param  string $value スラッシュ始まりの候補
     */
    private static function toSameOriginLocation(string $value): ?string
    {
        $parsed = parse_url(self::SAFE_ORIGIN.$value);
        if (! self::isSafeOrigin($parsed)) {
            return null;
        }

        $path = $parsed['path'] ?? '/';
        $search = isset($parsed['query']) ? '?'.$parsed['query'] : '';
        $hash = isset($parsed['fragment']) ? '#'.$parsed['fragment'] : '';
        $location = $path.$search.$hash;

        if (! self::isAbsoluteSlashPath($location) || self::hasUnsafeCharacters($location)) {
            return null;
        }

        return $location;
    }

    /**
     * ダミー origin として解釈できたか
     *
     * @param  array<string, mixed>|false $parsed URL 分解結果
     *
     * @phpstan-assert-if-true array<string, mixed> $parsed
     */
    private static function isSafeOrigin(array|false $parsed): bool
    {
        if ($parsed === false) {
            return false;
        }

        if (($parsed['scheme'] ?? '') !== 'https' || ($parsed['host'] ?? '') !== 'shocotte.invalid') {
            return false;
        }

        return ! isset($parsed['user']) || $parsed['user'] === '';
    }
}
