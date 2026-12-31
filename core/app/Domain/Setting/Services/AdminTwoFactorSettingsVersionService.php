<?php

declare(strict_types=1);

namespace App\Domain\Setting\Services;

use App\Models\Setting;
use Illuminate\Support\Facades\DB;

/**
 * 管理二段階認証の設定版
 *
 * site_settings には登録しない。この Service だけが更新する。
 */
final class AdminTwoFactorSettingsVersionService
{
    /** settings.key。公開一覧と汎用更新の対象外 */
    public const string KEY = 'admin_two_factor_settings_version';

    /**
     * 現在の版。行が無ければ 0
     */
    public function current(): int
    {
        $value = Setting::query()->whereKey(self::KEY)->value('value');
        if (! is_string($value) || preg_match('/\A[0-9]+\z/', $value) !== 1) {
            return 0;
        }

        return (int) $value;
    }

    /**
     * 版を 1 進める。公開フラグは常に false
     */
    public function increment(): int
    {
        return DB::transaction(function (): int {
            $row = Setting::query()->whereKey(self::KEY)->lockForUpdate()->first();
            $current = 0;
            if ($row !== null && is_string($row->value) && preg_match('/\A[0-9]+\z/', $row->value) === 1) {
                $current = (int) $row->value;
            }
            $next = $current + 1;

            Setting::query()->updateOrCreate(
                ['key' => self::KEY],
                [
                    'value' => (string) $next,
                    'public_visible' => false,
                ],
            );

            return $next;
        });
    }
}
