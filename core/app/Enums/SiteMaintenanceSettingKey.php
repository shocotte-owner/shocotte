<?php

declare(strict_types=1);

namespace App\Enums;

use App\Support\SiteSettings;

/**
 * 公開サイト全体のメンテナンス設定キー（config/shocotte.php と一致）
 */
enum SiteMaintenanceSettingKey: string
{
    case Enabled = 'site_maintenance_enabled';
    case Message = 'site_maintenance_message';

    /** 案内文の最大文字数 */
    public const int MESSAGE_MAX_LENGTH = 2000;

    /** site_settings に登録済みか */
    public function isRegistered(): bool
    {
        return SiteSettings::isRegistered($this->value);
    }
}
