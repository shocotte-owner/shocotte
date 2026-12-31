<?php

declare(strict_types=1);

namespace App\Support;

/**
 * 管理画面 URL の第1セグメント（`/{path}/...`）を扱う
 *
 * 値は .env の SHOCOTTE_ADMIN_PATH → config('shocotte.admin_path') から読む。
 * 不正値・予約語は既定の `admin` にフォールバックする（旧パスへのリダイレクトはしない）
 */
final class AdminBasePath
{
    public const string DEFAULT_PATH = 'admin';

    /**
     * フロント／プロキシと衝突するため管理プレフィックスに使えないセグメント
     *
     * @return list<string>
     */
    public static function reservedPaths(): array
    {
        return [
            '_next',
            'api',
            'sanctum',
            'storage',
            'mcp',
            'resolve',
            'articles',
            'forms',
            'member',
        ];
    }

    /**
     * 現在有効な管理画面ベースパスを返す（不正・失敗時は既定の `admin`）
     */
    public function path(): string
    {
        $raw = config('shocotte.admin_path', self::DEFAULT_PATH);
        $s = is_string($raw) ? strtolower(trim($raw)) : '';

        if ($s === '' || ! self::isValidSlugFormat($s) || in_array($s, self::reservedPaths(), true)) {
            return self::DEFAULT_PATH;
        }

        return $s;
    }

    /**
     * スラッグ形式（小文字英数字とハイフン）かどうか
     *
     * @param  string $s 検証対象文字列
     */
    public static function isValidSlugFormat(string $s): bool
    {
        if (strlen($s) < 1 || strlen($s) > 64) {
            return false;
        }

        return (bool) preg_match('/^[a-z0-9]+(?:-[a-z0-9]+)*$/', $s);
    }
}
