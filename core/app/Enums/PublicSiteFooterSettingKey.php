<?php

declare(strict_types=1);

namespace App\Enums;

use App\Support\SiteSettings;

/**
 * 公開サイトフッターの site_settings キー（config/shocotte.php と一致）
 */
enum PublicSiteFooterSettingKey: string
{
    case DescriptionHtml = 'site_footer_description_html';
    case CopyrightHtml = 'site_footer_copyright_html';
    case LinkColumns = 'site_footer_link_columns';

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
