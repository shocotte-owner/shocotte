<?php

declare(strict_types=1);

namespace App\Domain\Locale\Enums;

use App\Support\SiteSettings;

/**
 * 公開 locale の site_settings キー（config/shocotte.php と一致）
 */
enum PublicLocaleSettingKey: string
{
    case Enabled = 'public_i18n_enabled';
    case Primary = 'public_primary_locale';
    case Fallback = 'public_fallback_locale';
    case Locales = 'public_locales';

    /** site_settings に登録済みか */
    public function isRegistered(): bool
    {
        return SiteSettings::isRegistered($this->value);
    }

    /** config/shocotte.php の既定値 */
    public function configuredDefault(): ?string
    {
        $definitions = SiteSettings::definitions();

        if (! isset($definitions[$this->value])) {
            return null;
        }

        $default = $definitions[$this->value]['default'];

        return $default === null ? null : (string) $default;
    }
}
