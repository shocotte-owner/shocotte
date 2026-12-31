<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Domain\Setting\Exceptions\InvalidSettings;
use App\Domain\Setting\Services\SettingInputNormalizer;
use Tests\TestCase;

/**
 * {@see SettingInputNormalizer} の入力正規化
 */
final class SettingInputNormalizerTest extends TestCase
{
    /** 旧 top_page_display は sections に直す */
    public function test_legacy_top_page_display_becomes_sections(): void
    {
        $normalized = (new SettingInputNormalizer)->normalize([
            'topPageDisplay' => 'site_description',
        ]);

        self::assertSame('sections', $normalized['top_page_display']);
    }

    /** page は維持する */
    public function test_page_top_page_display_is_kept(): void
    {
        $normalized = (new SettingInputNormalizer)->normalize([
            'topPageDisplay' => 'page',
        ]);

        self::assertSame('page', $normalized['top_page_display']);
    }

    /** 未登録キーは InvalidSettings */
    public function test_unknown_key_is_rejected(): void
    {
        $this->expectException(InvalidSettings::class);

        (new SettingInputNormalizer)->normalize([
            'home_hero_badge' => 'x',
        ]);
    }

    /** 登録済みキーでも snake のマップキーは拒否する */
    public function test_snake_registered_key_is_rejected(): void
    {
        $this->expectException(InvalidSettings::class);

        (new SettingInputNormalizer)->normalize([
            'site_name' => 'X',
        ]);
    }
}
