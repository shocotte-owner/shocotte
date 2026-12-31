<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Support\SiteSettings;
use Tests\TestCase;

/**
 * site_settings 定義メタ（type / help_key）
 */
final class SiteSettingsDefinitionTest extends TestCase
{
    /** 全キーに type があり、site_name / site_description にヘルプがある */
    public function test_definitions_include_type_and_general_help_keys(): void
    {
        $definitions = SiteSettings::definitions();

        self::assertNotSame([], $definitions);

        foreach ($definitions as $key => $definition) {
            self::assertArrayHasKey('type', $definition, $key);
            self::assertNotSame('', $definition['type'], $key);
            self::assertArrayHasKey('options', $definition, $key);
            self::assertArrayHasKey('help_key', $definition, $key);
        }

        self::assertSame('text', $definitions['site_name']['type']);
        self::assertSame('ui.settings.help.siteName', $definitions['site_name']['help_key']);
        self::assertSame('textarea', $definitions['site_description']['type']);
        self::assertSame(
            'ui.settings.help.siteDescription',
            $definitions['site_description']['help_key'],
        );
        self::assertSame('json', $definitions['top_sections']['type']);
        self::assertSame('text', $definitions['top_page_display']['type']);
        self::assertSame(['sections', 'page'], $definitions['top_page_display']['options']);
        self::assertSame('text', $definitions['top_page_slug']['type']);
        self::assertSame('text', $definitions['top_meta_title']['type']);
        self::assertSame(
            'ui.settings.help.topMetaTitle',
            $definitions['top_meta_title']['help_key'],
        );
        self::assertSame('textarea', $definitions['top_meta_description']['type']);
        self::assertSame(
            'ui.settings.help.topMetaDescription',
            $definitions['top_meta_description']['help_key'],
        );
        self::assertArrayNotHasKey('home_hero_badge', $definitions);
        self::assertSame('boolean', $definitions['member_enabled']['type']);
        self::assertSame('boolean', $definitions['breadcrumb_enabled']['type']);
        self::assertSame('0', $definitions['breadcrumb_enabled']['default']);
        self::assertTrue($definitions['breadcrumb_enabled']['public_visible']);
        self::assertSame(
            'ui.settings.help.breadcrumbEnabled',
            $definitions['breadcrumb_enabled']['help_key'],
        );
        self::assertSame('boolean', $definitions['site_maintenance_enabled']['type']);
        self::assertSame('0', $definitions['site_maintenance_enabled']['default']);
        self::assertTrue($definitions['site_maintenance_enabled']['public_visible']);
        self::assertSame(
            'ui.settings.help.siteMaintenanceEnabled',
            $definitions['site_maintenance_enabled']['help_key'],
        );
        self::assertSame('textarea', $definitions['site_maintenance_message']['type']);
        self::assertSame('', $definitions['site_maintenance_message']['default']);
        self::assertTrue($definitions['site_maintenance_message']['public_visible']);
        self::assertSame(
            'ui.settings.help.siteMaintenanceMessage',
            $definitions['site_maintenance_message']['help_key'],
        );
    }
}
