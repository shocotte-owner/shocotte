<?php

declare(strict_types=1);

namespace App\Enums;

use App\Support\SiteSettings;

/**
 * 会員退会完了メール送信の site_settings キー（config/shocotte.php と一致）
 */
enum MemberWithdrawalEmailSettingKey: string
{
    case Enabled = 'member_withdrawal_email_enabled';

    /** site_settings に登録済みか */
    public function isRegistered(): bool
    {
        return SiteSettings::isRegistered($this->value);
    }

    /** config/shocotte.php の既定値 */
    public function configuredDefault(): string
    {
        $default = SiteSettings::definitions()[$this->value]['default'] ?? null;

        return $default === null ? '0' : (string) $default;
    }
}
