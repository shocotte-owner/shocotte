<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Domain\Setting\Actions\ListPublicSettingsAction;
use App\Domain\Setting\Dto\AdminSettingData;
use App\Domain\Setting\Services\SettingReadService;
use App\Models\Setting;
use App\Support\SiteSettings;
use Illuminate\Contracts\Container\BindingResolutionException;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

/**
 * {@see SettingReadService} の読取契約
 */
final class SettingReadServiceTest extends TestCase
{
    use RefreshDatabase;

    /** snapshotは未保存キーを定義の既定値で補完する */
    public function test_snapshot_fills_missing_keys_with_defaults(): void
    {
        $snapshot = $this->app->make(SettingReadService::class)->snapshot();

        foreach (SiteSettings::definitions() as $key => $definition) {
            self::assertSame($definition['default'], $snapshot->get($key));
        }
    }

    /** snapshotは登録済みDB値で既定値を上書きする */
    public function test_snapshot_uses_stored_value(): void
    {
        Setting::query()->updateOrCreate(
            ['key' => 'site_name'],
            ['value' => 'Stored', 'public_visible' => false],
        );

        $snapshot = $this->app->make(SettingReadService::class)->snapshot();

        self::assertSame('Stored', $snapshot->get('site_name'));
    }

    /** 管理一覧はDTOを返し、公開可否は設定定義に従う */
    public function test_admin_list_projects_definition_visibility_to_dto(): void
    {
        Setting::query()->updateOrCreate(
            ['key' => 'site_name'],
            ['value' => 'Stored', 'public_visible' => false],
        );

        $setting = $this->app->make(SettingReadService::class)
            ->listAdmin()
            ->firstWhere('key', 'site_name');

        self::assertInstanceOf(AdminSettingData::class, $setting);
        self::assertSame('site_name', $setting->key);
        self::assertTrue($setting->publicVisible);
        self::assertSame('text', $setting->type);
        self::assertSame('ui.settings.help.siteName', $setting->helpKey);
    }

    /** 管理一覧は DB に無い登録キーを定義の既定値で補完する（行は作らない） */
    public function test_admin_list_fills_missing_registered_keys_without_insert(): void
    {
        Setting::query()->where('key', 'breadcrumb_enabled')->delete();

        $setting = $this->app->make(SettingReadService::class)
            ->listAdmin()
            ->firstWhere('key', 'breadcrumb_enabled');

        self::assertInstanceOf(AdminSettingData::class, $setting);
        self::assertSame('0', $setting->value);
        self::assertSame('boolean', $setting->type);
        self::assertNull(
            Setting::query()->where('key', 'breadcrumb_enabled')->first(),
        );
    }

    /** 公開projectionは1回の設定snapshotだけを読む
     *
     * @throws BindingResolutionException コンテナ解決に失敗した場合
     */
    public function test_public_projection_reads_settings_once(): void
    {
        Setting::query()->where('key', 'member_enabled')->update(['value' => '1']);
        DB::flushQueryLog();
        DB::enableQueryLog();

        $request = Request::create('/api/settings', 'GET');
        $this->app->instance('request', $request);
        $this->app->make(ListPublicSettingsAction::class)->execute($request);

        $settingsQueries = array_filter(
            DB::getQueryLog(),
            static fn (array $query): bool => str_contains($query['query'], 'settings'),
        );
        DB::disableQueryLog();

        self::assertCount(1, $settingsQueries);
    }
}
