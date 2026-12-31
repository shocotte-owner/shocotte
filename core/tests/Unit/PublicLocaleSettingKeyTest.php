<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Domain\Locale\Enums\PublicLocaleSettingKey;
use App\Support\SiteSettings;
use Tests\TestCase;

/** {@see PublicLocaleSettingKey} と site_settings 定義の整合 */
final class PublicLocaleSettingKeyTest extends TestCase
{
    /** enum の全キーが config/shocotte.php site_settings に登録されている */
    public function test_all_cases_are_registered_in_site_settings(): void
    {
        foreach (PublicLocaleSettingKey::cases() as $case) {
            self::assertTrue(
                SiteSettings::isRegistered($case->value),
                "Missing site_settings definition for {$case->value}",
            );
        }
    }
}
