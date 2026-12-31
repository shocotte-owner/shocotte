<?php

declare(strict_types=1);

namespace App\Enums;

use App\Support\SiteSettings;

/**
 * TOP 表示の site_settings キー（config/shocotte.php と一致）
 */
enum TopSectionsSettingKey: string
{
    case Sections = 'top_sections';
    case Display = 'top_page_display';
    case Slug = 'top_page_slug';
    case MetaTitle = 'top_meta_title';
    case MetaDescription = 'top_meta_description';

    /**
     * TOP 設定キー一覧（snake）
     *
     * @return list<string>
     */
    public static function values(): array
    {
        return array_map(static fn (self $key): string => $key->value, self::cases());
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
