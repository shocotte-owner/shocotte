<?php

declare(strict_types=1);

namespace App\Enums;

use App\Support\SiteSettings;

/**
 * 会員メールアドレス確認の site_settings キー（config/shocotte.php と一致）
 */
enum MemberEmailVerificationSettingKey: string
{
    case Enabled = 'member_email_verification_enabled';

    /** site_settings に登録済みか */
    public function isRegistered(): bool
    {
        return SiteSettings::isRegistered($this->value);
    }

    /** config/shocotte.php の既定値 */
    public function configuredDefault(): string
    {
        $default = SiteSettings::definitions()[$this->value]['default'] ?? null;

        return $default === null ? '1' : (string) $default;
    }
}
