<?php

declare(strict_types=1);

namespace App\Domain\Setting\Services;

use App\Domain\Setting\Dto\AdminSettingData;
use App\Domain\Setting\Dto\SettingSnapshot;
use App\Enums\TopSectionsSettingKey;
use App\Models\Setting;
use App\Support\SiteSettings;
use Illuminate\Support\Collection;

/**
 * サイト設定の読取
 */
final class SettingReadService
{
    /**
     * 登録済み設定をキー順で返す。
     * DB に無い登録キーは定義の既定値で補完する（一覧 GET は行を作らない）
     *
     * @return Collection<int, AdminSettingData>
     */
    public function listAdmin(): Collection
    {
        $definitions = SiteSettings::definitions();
        $stored = Setting::query()
            ->whereIn('key', array_keys($definitions))
            ->get()
            ->keyBy('key');

        return collect($definitions)
            ->map(
                static function (array $definition, string $key) use ($stored): AdminSettingData {
                    $row = $stored->get($key);

                    return new AdminSettingData(
                        key: $key,
                        value: $row === null
                            ? $definition['default']
                            : ($row->value === null ? null : (string) $row->value),
                        publicVisible: $definition['public_visible'],
                        type: $definition['type'],
                        options: $definition['options'],
                        helpKey: $definition['help_key'],
                    );
                },
            )
            ->sortBy(static fn (AdminSettingData $setting): string => $setting->key)
            ->values();
    }

    /**
     * TOP ページ用の管理設定行だけ返す
     *
     * @return Collection<int, AdminSettingData>
     */
    public function listAdminTop(): Collection
    {
        $allowed = array_flip(TopSectionsSettingKey::values());

        return $this->listAdmin()
            ->filter(static fn (AdminSettingData $row): bool => isset($allowed[$row->key]))
            ->values();
    }

    /**
     * 登録済み設定を一括取得する
     *
     * @param boolean $lockForUpdate 更新完了まで既存行をロックするか
     */
    public function snapshot(bool $lockForUpdate = false): SettingSnapshot
    {
        $definitions = SiteSettings::definitions();
        $values = array_map(function ($definition) {
            return $definition['default'];
        }, $definitions);

        $query = Setting::query()->whereIn('key', array_keys($definitions));
        if ($lockForUpdate) {
            $query->lockForUpdate();
        }

        $stored = $query->pluck('value', 'key');
        foreach ($stored as $key => $value) {
            $values[(string) $key] = $value === null ? null : (string) $value;
        }

        return new SettingSnapshot($values);
    }

    /**
     * 1設定値を取得する
     *
     * @param string      $key     設定キー
     * @param string|null $default 既定値
     */
    public function value(string $key, ?string $default = null): ?string
    {
        return $this->snapshot()->get($key, $default);
    }
}
