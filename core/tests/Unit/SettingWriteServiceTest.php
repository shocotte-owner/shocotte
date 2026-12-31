<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Domain\Setting\Exceptions\InvalidSettings;
use App\Domain\Setting\Services\AdminTwoFactorSettingsVersionService;
use App\Domain\Setting\Services\SettingWriteService;
use App\Models\Setting;
use App\Support\SiteSettings;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/**
 * {@see SettingWriteService} の書き込み契約
 */
final class SettingWriteServiceTest extends TestCase
{
    use RefreshDatabase;

    private SettingWriteService $service;

    /** {@inheritDoc} */
    protected function setUp(): void
    {
        parent::setUp();
        $this->service = new SettingWriteService;
    }

    /** ensure で登録キーが DB に揃う */
    public function test_ensure_creates_registered_keys(): void
    {
        $this->service->ensureRegisteredKeysExist();

        $keys = Setting::query()->pluck('key')->all();
        foreach (array_keys(SiteSettings::definitions()) as $registered) {
            self::assertContains($registered, $keys);
        }
    }

    /** 登録済みキーは value を更新できる */
    public function test_save_values_updates_registered_key(): void
    {
        $this->service->ensureRegisteredKeysExist();

        $this->service->saveValues(['site_name' => 'Updated Site']);

        self::assertSame(
            'Updated Site',
            Setting::query()->where('key', 'site_name')->value('value'),
        );
    }

    /** 未登録キーは既存行がなければ create しない */
    public function test_save_values_does_not_create_unregistered_key(): void
    {
        $this->service->ensureRegisteredKeysExist();

        $this->service->saveValues(['totally_unknown_setting_key' => 'x']);

        self::assertNull(
            Setting::query()->where('key', 'totally_unknown_setting_key')->first(),
        );
    }

    /** 未登録キーは既存行があっても更新しない */
    public function test_save_values_ignores_existing_unregistered_row(): void
    {
        Setting::query()->create([
            'key' => 'legacy_orphan_key',
            'value' => 'old',
            'public_visible' => false,
        ]);

        $this->service->saveValues(['legacy_orphan_key' => 'new']);

        self::assertSame(
            'old',
            Setting::query()->where('key', 'legacy_orphan_key')->value('value'),
        );
    }

    /** ensure は旧 top_page_display を sections に直す */
    public function test_ensure_remaps_legacy_top_page_display(): void
    {
        $this->service->ensureRegisteredKeysExist();
        Setting::query()->where('key', 'top_page_display')->update([
            'value' => 'site_description',
        ]);

        $this->service->ensureRegisteredKeysExist();

        self::assertSame(
            'sections',
            Setting::query()->where('key', 'top_page_display')->value('value'),
        );
    }

    /** ensure は廃止キーの行を削除する */
    public function test_ensure_deletes_unregistered_keys(): void
    {
        Setting::query()->create([
            'key' => 'home_hero_badge',
            'value' => 'x',
            'public_visible' => false,
        ]);

        $this->service->ensureRegisteredKeysExist();

        self::assertNull(
            Setting::query()->where('key', 'home_hero_badge')->first(),
        );
    }

    /** 設定版は登録キーではなく、ensure でも消さない */
    public function test_ensure_keeps_two_factor_settings_version(): void
    {
        Setting::query()->create([
            'key' => AdminTwoFactorSettingsVersionService::KEY,
            'value' => '3',
            'public_visible' => false,
        ]);

        $this->service->ensureRegisteredKeysExist();

        self::assertSame(
            '3',
            Setting::query()->where('key', AdminTwoFactorSettingsVersionService::KEY)->value('value'),
        );
    }

    /** 汎用保存は認証設定の変更を受け付けない */
    public function test_save_values_rejects_two_factor_changes(): void
    {
        $this->service->ensureRegisteredKeysExist();
        $this->expectException(InvalidSettings::class);

        $this->service->saveValues(['admin_two_factor_enabled' => '1']);
    }
}
