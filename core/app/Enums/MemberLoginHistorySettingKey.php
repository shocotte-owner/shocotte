<?php

declare(strict_types=1);

namespace App\Enums;

use App\Support\SiteSettings;

/**
 * 会員ログイン履歴の site_settings キー（config/shocotte.php と一致）
 */
enum MemberLoginHistorySettingKey: string
{
    case Enabled = 'member_login_history_enabled';
    case RetentionLimited = 'member_login_history_retention_limited';
    case MaxEntries = 'member_login_history_max_entries';
    case DisplayMax = 'member_login_history_display_max';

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
