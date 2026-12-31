<?php

declare(strict_types=1);

namespace App\Domain\Setting\Services;

use App\Domain\PublicSite\Enums\TopPageMode;
use App\Domain\Setting\Exceptions\InvalidSettings;
use App\Enums\TopSectionsSettingKey;
use App\Support\ApiCase;
use App\Support\SiteSettings;

/**
 * Settings API入力を内部キーへ正規化する
 */
final class SettingInputNormalizer
{
    /**
     * @param  array<string, string|null> $settings Wire形式の設定値
     * @return array<string, string|null>
     *
     * @throws InvalidSettings 未登録キーを含む場合.
     */
    public function normalize(array $settings): array
    {
        $definitions = SiteSettings::definitions();
        $registeredKeys = array_keys($definitions);
        $errors = [];

        foreach (ApiCase::unknownSettingWireKeys($settings, $registeredKeys) as $wireKey) {
            $errors[$wireKey] = [__('admin.settings_validation.unknown_key')];
        }

        if ($errors !== []) {
            throw new InvalidSettings($errors);
        }

        $normalized = ApiCase::mapSettingKeys($settings, $registeredKeys);

        foreach ($normalized as $key => $value) {
            if ($value === null) {
                $normalized[$key] = $definitions[$key]['default'];
            }
        }

        $displayKey = TopSectionsSettingKey::Display->value;
        if (array_key_exists($displayKey, $normalized)) {
            $raw = $normalized[$displayKey];
            $normalized[$displayKey] = TopPageMode::fromSetting(
                $raw === null ? null : (string) $raw,
            )->value;
        }

        /** @var array<string, string|null> $normalized */
        return $normalized;
    }
}
