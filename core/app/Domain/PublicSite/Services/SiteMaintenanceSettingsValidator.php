<?php

declare(strict_types=1);

namespace App\Domain\PublicSite\Services;

use App\Enums\SiteMaintenanceSettingKey;

/**
 * 公開サイト全体のメンテナンス設定の管理保存検証
 */
final readonly class SiteMaintenanceSettingsValidator
{
    /**
     * 管理画面保存時のスイッチを検証する。案内文は SitePublicCopyTranslatableService
     *
     * @param  array<string, mixed> $settings 正規化済み settings マップ
     * @return array<string, list<string>>
     */
    public static function validateAdminSettings(array $settings): array
    {
        $errors = [];
        $enabledKey = SiteMaintenanceSettingKey::Enabled->value;
        if (array_key_exists($enabledKey, $settings) && ! self::isEnabledFlag($settings[$enabledKey])) {
            $errors[$enabledKey] = [
                __('admin.settings_validation.site_maintenance_enabled_invalid'),
            ];
        }

        return $errors;
    }

    /**
     * スイッチ値が有効または無効か
     *
     * @param mixed $value 保存値
     */
    private static function isEnabledFlag(mixed $value): bool
    {
        return $value === '0' || $value === '1';
    }
}
