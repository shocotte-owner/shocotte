<?php

declare(strict_types=1);

namespace App\Enums;

use App\Support\SiteSettings;

/**
 * 会員パスワード方針の site_settings キー（config/shocotte.php と一致）
 */
enum MemberPasswordSettingKey: string
{
    case MinLength = 'member_password_min_length';
    case RequireLetter = 'member_password_require_letter';
    case RequireNumber = 'member_password_require_number';
    case RequireSymbol = 'member_password_require_symbol';

    /**
     * ON/OFF トグル系キー
     *
     * @return list<self>
     */
    public static function flags(): array
    {
        return [
            self::RequireLetter,
            self::RequireNumber,
            self::RequireSymbol,
        ];
    }

    /** site_settings に登録済みか */
    public function isRegistered(): bool
    {
        return SiteSettings::isRegistered($this->value);
    }

    /** config/shocotte.php の既定値 */
    public function configuredDefault(): ?string
    {
        $default = SiteSettings::definitions()[$this->value]['default'] ?? null;

        return $default === null ? null : (string) $default;
    }
}
