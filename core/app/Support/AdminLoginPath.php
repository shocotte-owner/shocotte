<?php

declare(strict_types=1);

namespace App\Support;

use App\Domain\Setting\Services\SettingReadService;
use Throwable;

/**
 * 管理画面ログイン URL のセグメント（`/admin/{segment}`）を扱う
 *
 * サイト設定 `admin_login_path` で先頭セグメントを変更でき、既定の `login` 以外にすることで
 * 管理ログイン URL を秘匿できる
 */
final class AdminLoginPath
{
    public const string DEFAULT_SEGMENT = 'login';

    /**
     * @param SettingReadService $settingRead 設定読取
     */
    public function __construct(private readonly SettingReadService $settingRead) {}

    /**
     * `/admin` 直下で予約済みのセグメント（管理パネルのルートと衝突させない）
     *
     * @return list<string>
     */
    public static function reservedSegments(): array
    {
        return [
            'dashboard', 'profile', 'articles', 'contents', 'pages', 'media',
            'categories', 'tags', 'taxonomy', 'users', 'roles', 'permissions',
            'activity', 'form-submissions', 'settings', 'logout',
        ];
    }

    /**
     * 現在の有効なログインセグメントを返す（不正値・失敗時は既定の `login`）
     */
    public function segment(): string
    {
        try {
            $raw = $this->settingRead->value('admin_login_path', self::DEFAULT_SEGMENT);
            $s = is_string($raw) ? strtolower(trim($raw)) : '';

            if ($s === '' || ! self::isValidSlugFormat($s) || in_array($s, self::reservedSegments(), true)) {
                return self::DEFAULT_SEGMENT;
            }

            return $s;
        } catch (Throwable) {
            return self::DEFAULT_SEGMENT;
        }
    }

    /**
     * スラッグ形式（小文字英数字とハイフン）かどうか
     *
     * @param  string $s 検証対象文字列.
     */
    private static function isValidSlugFormat(string $s): bool
    {
        if (strlen($s) < 1 || strlen($s) > 64) {
            return false;
        }

        return (bool) preg_match('/^[a-z0-9]+(?:-[a-z0-9]+)*$/', $s);
    }
}
