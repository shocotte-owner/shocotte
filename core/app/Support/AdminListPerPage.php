<?php

declare(strict_types=1);

namespace App\Support;

use Illuminate\Http\Request;

/** 管理一覧の 1 ページあたり件数（perPage クエリ） */
final class AdminListPerPage
{
    private const int MIN = 1;

    private const int MAX = 100;

    /**
     * 許可された perPage 一覧（config / .env 由来）
     *
     * @return list<int>
     */
    public static function allowed(): array
    {
        $raw = config('shocotte.admin_list_per_page.allowed');

        if (! is_array($raw)) {
            $raw = [];
        }

        $values = self::sanitizeAllowed($raw);

        if ($values !== []) {
            return $values;
        }

        $configuredDefault = self::configuredDefault();

        return $configuredDefault >= self::MIN && $configuredDefault <= self::MAX
            ? [$configuredDefault]
            : [];
    }

    /** 未指定・不正時の既定 perPage */
    public static function default(): int
    {
        $default = self::configuredDefault();
        $allowed = self::allowed();

        if ($allowed === []) {
            return $default;
        }

        return in_array($default, $allowed, true) ? $default : $allowed[0];
    }

    /**
     * GET クエリ perPage（camelCase）を検証して返す
     *
     * @param  Request      $request HTTP リクエスト.
     * @param  integer|null $default 未指定・不正時の既定値（null なら config 既定）.
     */
    public static function resolve(Request $request, ?int $default = null): int
    {
        $default ??= self::default();
        $raw = $request->query('perPage');

        if (! is_numeric($raw)) {
            return $default;
        }

        $value = (int) $raw;

        return in_array($value, self::allowed(), true) ? $value : $default;
    }

    /**
     * 任意の perPage を許可リストで正規化
     *
     * @param  integer|null $perPage ページあたり件数.
     */
    public static function normalize(?int $perPage): int
    {
        if ($perPage !== null && in_array($perPage, self::allowed(), true)) {
            return $perPage;
        }

        return self::default();
    }

    /** config の既定 perPage */
    private static function configuredDefault(): int
    {
        $configured = config('shocotte.admin_list_per_page.default');

        return is_numeric($configured) ? (int) $configured : 0;
    }

    /**
     * config の allowed を検証して返す
     *
     * @param  array<mixed> $raw Config の allowed 配列.
     * @return list<int>
     */
    private static function sanitizeAllowed(array $raw): array
    {
        $values = [];
        foreach ($raw as $item) {
            if (! is_int($item) && ! is_numeric($item)) {
                continue;
            }

            $value = (int) $item;
            if ($value >= self::MIN && $value <= self::MAX) {
                $values[] = $value;
            }
        }

        $values = array_values(array_unique($values));
        sort($values);

        return $values;
    }
}
