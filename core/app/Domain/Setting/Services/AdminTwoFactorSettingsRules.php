<?php

declare(strict_types=1);

namespace App\Domain\Setting\Services;

use App\Domain\Authorization\Enums\AdminTwoFactorMethod;
use App\Domain\Authorization\Enums\AdminTwoFactorSettingKey;

/**
 * 管理二段階認証のサイト設定値
 */
final class AdminTwoFactorSettingsRules
{
    /**
     * 有効フラグと方式だけを見る
     *
     * @param  array<string, mixed> $settings 正規化済み settings マップ
     * @return array<string, list<string>>
     */
    public static function validateAdminSettings(array $settings): array
    {
        $errors = [];
        $enabledKey = AdminTwoFactorSettingKey::Enabled->value;
        if (array_key_exists($enabledKey, $settings) && ! self::isEnabledFlag($settings[$enabledKey])) {
            $errors[$enabledKey] = [
                __('admin.settings_validation.admin_two_factor_enabled_invalid'),
            ];
        }

        $methodKey = AdminTwoFactorSettingKey::Method->value;
        if (array_key_exists($methodKey, $settings) && ! self::isMethod($settings[$methodKey])) {
            $errors[$methodKey] = [
                __('admin.settings_validation.admin_two_factor_method_invalid'),
            ];
        }

        return $errors;
    }

    /**
     * 有効または無効か
     *
     * @param  mixed $value 保存値
     */
    private static function isEnabledFlag(mixed $value): bool
    {
        return $value === '0' || $value === '1';
    }

    /**
     * 選べる方式か
     *
     * @param  mixed $value 保存値
     */
    private static function isMethod(mixed $value): bool
    {
        return is_string($value) && AdminTwoFactorMethod::tryFrom($value) !== null;
    }
}
