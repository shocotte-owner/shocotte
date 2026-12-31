<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Domain\PublicSite\Services\TopPageSeoService;
use App\Domain\Setting\Dto\SettingSnapshot;
use App\Domain\Setting\Services\SettingWriteService;
use App\Enums\TopSectionsSettingKey;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/** {@see TopPageSeoService} */
final class TopPageSeoServiceTest extends TestCase
{
    use RefreshDatabase;

    private TopPageSeoService $service;

    /** {@inheritdoc} */
    protected function setUp(): void
    {
        parent::setUp();
        (new SettingWriteService)->ensureRegisteredKeysExist();
        $this->service = app(TopPageSeoService::class);
    }

    /** 上限内の TOP SEO は通る */
    public function test_accepts_meta_within_limits(): void
    {
        $errors = $this->service->validateAdminSettings([
            TopSectionsSettingKey::MetaTitle->value => str_repeat('a', 255),
            TopSectionsSettingKey::MetaDescription->value => str_repeat('b', 500),
        ], new SettingSnapshot([]));

        self::assertSame([], $errors);
    }

    /** 未送信キーは検証しない */
    public function test_skips_missing_keys(): void
    {
        self::assertSame([], $this->service->validateAdminSettings([], new SettingSnapshot([])));
    }

    /** 255 文字超の title は拒否する */
    public function test_rejects_meta_title_over_255(): void
    {
        $errors = $this->service->validateAdminSettings([
            TopSectionsSettingKey::MetaTitle->value => str_repeat('a', 256),
        ], new SettingSnapshot([]));

        self::assertArrayHasKey(TopSectionsSettingKey::MetaTitle->value, $errors);
    }

    /** 500 文字超の description は拒否する */
    public function test_rejects_meta_description_over_500(): void
    {
        $errors = $this->service->validateAdminSettings([
            TopSectionsSettingKey::MetaDescription->value => str_repeat('b', 501),
        ], new SettingSnapshot([]));

        self::assertArrayHasKey(TopSectionsSettingKey::MetaDescription->value, $errors);
    }
}
