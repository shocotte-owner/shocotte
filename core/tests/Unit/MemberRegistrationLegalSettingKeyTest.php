<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Enums\MemberRegistrationLegalSettingKey;
use App\Support\SiteSettings;
use Tests\TestCase;

/** {@see MemberRegistrationLegalSettingKey} と site_settings 定義の整合 */
final class MemberRegistrationLegalSettingKeyTest extends TestCase
{
    /** enum の全キーが config/shocotte.php site_settings に登録されている */
    public function test_all_cases_are_registered_in_site_settings(): void
    {
        foreach (MemberRegistrationLegalSettingKey::cases() as $case) {
            self::assertTrue(
                SiteSettings::isRegistered($case->value),
                "Missing site_settings definition for {$case->value}",
            );
            self::assertNotNull(
                $case->configuredDefault(),
                "Missing default for {$case->value}",
            );
        }
    }
}
