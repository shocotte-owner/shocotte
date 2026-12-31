<?php

declare(strict_types=1);

namespace App\Support;

use Illuminate\Http\Request;

/** 管理一覧の GET クエリ正規化 */
final class AdminListQuery
{
    /**
     * 空文字を除いたクエリ文字列を返す
     *
     * @param  Request $request HTTP リクエスト
     * @param  string  $key     クエリキー
     */
    public static function text(Request $request, string $key): ?string
    {
        $raw = $request->query($key);
        if (! is_string($raw)) {
            return null;
        }

        $trimmed = trim($raw);

        return $trimmed !== '' ? $trimmed : null;
    }

    /**
     * 正の整数クエリを返す
     *
     * @param  Request $request HTTP リクエスト
     * @param  string  $key     クエリキー
     */
    public static function positiveInt(Request $request, string $key): ?int
    {
        $raw = $request->query($key);
        if (! is_numeric($raw)) {
            return null;
        }

        $value = (int) $raw;

        return $value > 0 ? $value : null;
    }

    /**
     * ソート方向を返す（不正値は null）
     *
     * @param  Request $request HTTP リクエスト
     * @return 'asc'|'desc'|null
     */
    public static function dir(Request $request): ?string
    {
        $rawDir = $request->query('dir');

        return in_array($rawDir, ['asc', 'desc'], true)
            ? $rawDir
            : null;
    }

    /**
     * 真偽フラグのクエリを返す（1 / true のみ true）
     *
     * @param  Request $request HTTP リクエスト
     * @param  string  $key     クエリキー
     */
    public static function flag(Request $request, string $key): bool
    {
        $raw = $request->query($key);

        return $raw === true
            || $raw === 1
            || $raw === '1'
            || $raw === 'true';
    }
}
