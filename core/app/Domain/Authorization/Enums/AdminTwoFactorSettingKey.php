<?php

declare(strict_types=1);

namespace App\Domain\Authorization\Enums;

/**
 * 管理二段階認証の site_settings キー
 *
 * site_settings に登録し、公開一覧には出さない。
 */
enum AdminTwoFactorSettingKey: string
{
    case Enabled = 'admin_two_factor_enabled';
    case Method = 'admin_two_factor_method';

    /**
     * 保存キー一覧
     *
     * @return list<string>
     */
    public static function values(): array
    {
        return array_map(static fn (self $key): string => $key->value, self::cases());
    }
}
