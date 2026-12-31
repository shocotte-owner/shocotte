<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Enums\TopSectionsSettingKey;
use App\Support\SiteSettings;
use Tests\TestCase;

/** {@see TopSectionsSettingKey} と site_settings 定義の整合 */
final class TopSectionsSettingKeyTest extends TestCase
{
    /** enum の全キーが config/shocotte.php site_settings に登録されている */
    public function test_all_cases_are_registered_in_site_settings(): void
    {
        foreach (TopSectionsSettingKey::cases() as $case) {
            self::assertTrue(
                SiteSettings::isRegistered($case->value),
                "Missing site_settings definition for {$case->value}",
            );
        }

        self::assertSame('[]', TopSectionsSettingKey::Sections->configuredDefault());
        self::assertSame('json', SiteSettings::definitions()[TopSectionsSettingKey::Sections->value]['type']);
        self::assertSame('sections', TopSectionsSettingKey::Display->configuredDefault());
        self::assertSame(
            ['sections', 'page'],
            SiteSettings::definitions()[TopSectionsSettingKey::Display->value]['options'],
        );
        self::assertSame('', TopSectionsSettingKey::Slug->configuredDefault());
        self::assertSame('text', SiteSettings::definitions()[TopSectionsSettingKey::Slug->value]['type']);
        self::assertSame('', TopSectionsSettingKey::MetaTitle->configuredDefault());
        self::assertSame('text', SiteSettings::definitions()[TopSectionsSettingKey::MetaTitle->value]['type']);
        self::assertSame('', TopSectionsSettingKey::MetaDescription->configuredDefault());
        self::assertSame(
            'textarea',
            SiteSettings::definitions()[TopSectionsSettingKey::MetaDescription->value]['type'],
        );
    }
}
