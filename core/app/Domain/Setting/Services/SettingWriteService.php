<?php

declare(strict_types=1);

namespace App\Domain\Setting\Services;

use App\Domain\Authorization\Enums\AdminTwoFactorSettingKey;
use App\Domain\PublicSite\Enums\TopPageMode;
use App\Domain\Setting\Exceptions\InvalidSettings;
use App\Enums\TopSectionsSettingKey;
use App\Models\Setting;
use App\Support\SiteSettings;

/**
 * 登録済みサイト設定の書込
 */
final class SettingWriteService
{
    /**
     * 登録済みキーがなければ既定値で作成する
     */
    public function ensureRegisteredKeysExist(): void
    {
        $definitions = SiteSettings::definitions();
        foreach ($definitions as $key => $definition) {
            Setting::query()->firstOrCreate(
                ['key' => $key],
                [
                    'value' => $definition['default'],
                    'public_visible' => $definition['public_visible'],
                ],
            );
        }

        $this->remapLegacyTopPageDisplay();
        $this->deleteUnregisteredKeys(array_keys($definitions));
    }

    /**
     * 公開読取と同じ規則で旧 TOP 表示値を sections に直す
     */
    private function remapLegacyTopPageDisplay(): void
    {
        $displayKey = TopSectionsSettingKey::Display->value;
        $stored = Setting::query()->where('key', $displayKey)->value('value');
        $normalized = TopPageMode::fromSetting(
            $stored === null ? null : (string) $stored,
        )->value;
        if ($stored === $normalized) {
            return;
        }

        Setting::query()->where('key', $displayKey)->update(['value' => $normalized]);
    }

    /**
     * 定義から外れた設定行を削除する
     *
     * @param list<string> $registeredKeys 登録済みキー
     */
    private function deleteUnregisteredKeys(array $registeredKeys): void
    {
        $keep = [...$registeredKeys, AdminTwoFactorSettingsVersionService::KEY];
        Setting::query()->whereNotIn('key', $keep)->delete();
    }

    /**
     * 登録済み設定だけを一括保存する
     *
     * @param array<string, mixed> $settings 設定値
     */
    public function saveValues(array $settings): void
    {
        $this->rejectTwoFactorChanges($settings);
        $this->persist($settings);
    }

    /**
     * 再認証と変更先確認を終えた認証設定の保存
     *
     * @param  array<string, mixed> $settings 設定値
     */
    public function saveProvenTwoFactorValues(array $settings): void
    {
        $this->persist($settings);
    }

    /**
     * 値が変わる認証設定を、証明なしの経路から書けないようにする
     *
     * @param  array<string, mixed> $settings 設定値
     *
     * @throws InvalidSettings 認証設定が変わる場合
     */
    private function rejectTwoFactorChanges(array $settings): void
    {
        $definitions = SiteSettings::definitions();
        foreach (AdminTwoFactorSettingKey::cases() as $key) {
            if (! array_key_exists($key->value, $settings)) {
                continue;
            }

            $incoming = $settings[$key->value] === null
                ? (string) $definitions[$key->value]['default']
                : (string) $settings[$key->value];
            $stored = Setting::query()->where('key', $key->value)->value('value');
            $current = is_string($stored) ? $stored : (string) $definitions[$key->value]['default'];
            if ($incoming !== $current) {
                throw new InvalidSettings([
                    $key->value => [__('admin.settings_validation.admin_two_factor_reauth_required')],
                ]);
            }
        }
    }

    /**
     * 登録済み設定だけを保存する
     *
     * @param  array<string, mixed> $settings 設定値
     */
    private function persist(array $settings): void
    {
        $definitions = SiteSettings::definitions();
        foreach ($settings as $key => $value) {
            if (! array_key_exists($key, $definitions)) {
                continue;
            }

            $definition = $definitions[$key];
            Setting::query()->updateOrCreate(
                ['key' => $key],
                [
                    'value' => $value === null ? $definition['default'] : (string) $value,
                    'public_visible' => $definition['public_visible'],
                ],
            );
        }
    }
}
