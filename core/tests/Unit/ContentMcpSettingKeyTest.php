<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Enums\ContentMcpSettingKey;
use App\Support\SiteSettings;
use Tests\TestCase;

/** {@see ContentMcpSettingKey} と site_settings 定義の整合 */
final class ContentMcpSettingKeyTest extends TestCase
{
    /** enum の全キーが config/shocotte.php site_settings に登録されている */
    public function test_all_cases_are_registered_in_site_settings(): void
    {
        foreach (ContentMcpSettingKey::cases() as $case) {
            self::assertTrue(
                SiteSettings::isRegistered($case->value),
                "Missing site_settings definition for {$case->value}",
            );
        }
    }

    /** 公開許可の既定は拒否（0） */
    public function test_allow_publish_default_is_denied(): void
    {
        self::assertSame('0', ContentMcpSettingKey::AllowPublish->configuredDefault());
    }
}
