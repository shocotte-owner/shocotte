<?php

declare(strict_types=1);

namespace App\Enums;

use App\Support\SiteSettings;

/**
 * 会員登録規約の site_settings キー（config/shocotte.php と一致）
 */
enum MemberRegistrationLegalSettingKey: string
{
    case Enabled = 'member_registration_legal_enabled';
    case PrivacyHtml = 'member_registration_privacy_html';
    case TermsHtml = 'member_registration_terms_html';
    case MandatedVersionId = 'member_registration_legal_mandated_version_id';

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
