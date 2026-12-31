<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Domain\Setting\Services\SettingWriteService;
use App\Enums\RoleSlug;
use App\Models\Setting;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

/**
 * 公開パンくず設定の API 契約
 */
final class PublicBreadcrumbSettingsApiTest extends TestCase
{
    use RefreshDatabase;

    /** {@inheritDoc} */
    protected function setUp(): void
    {
        parent::setUp();
        (new SettingWriteService)->ensureRegisteredKeysExist();
    }

    /** GET /api/settings に breadcrumbEnabled が既定 OFF で含まれる */
    public function test_public_settings_exposes_breadcrumb_enabled_default_off(): void
    {
        $json = $this->getJson('/api/settings')->assertOk()->json();

        self::assertArrayHasKey('breadcrumbEnabled', $json);
        self::assertSame('0', $json['breadcrumbEnabled']);
    }

    /** 管理者が ON にすると公開 API に反映される */
    public function test_admin_can_enable_breadcrumb_and_public_api_reflects(): void
    {
        Sanctum::actingAs(User::factory()->create(['role' => RoleSlug::Admin->value]));

        $this->putJson('/api/admin/settings', [
            'settings' => [
                'breadcrumbEnabled' => '1',
            ],
        ])->assertOk();

        $json = $this->getJson('/api/settings')->assertOk()->json();
        self::assertSame('1', $json['breadcrumbEnabled']);
    }

    /** snake_case の未登録風キーは拒否する（Wire は camel のみ） */
    public function test_admin_breadcrumb_update_rejects_snake_key(): void
    {
        Sanctum::actingAs(User::factory()->create(['role' => RoleSlug::Admin->value]));

        $this->putJson('/api/admin/settings', [
            'settings' => [
                'breadcrumb_enabled' => '1',
            ],
        ])->assertStatus(422);
    }

    /** 管理一覧は DB 行が無くても breadcrumbEnabled を返す */
    public function test_admin_settings_list_includes_breadcrumb_when_row_missing(): void
    {
        Setting::query()->where('key', 'breadcrumb_enabled')->delete();
        Sanctum::actingAs(User::factory()->create(['role' => RoleSlug::Admin->value]));

        $keys = collect($this->getJson('/api/admin/settings')->assertOk()->json())
            ->pluck('key')
            ->all();

        self::assertContains('breadcrumbEnabled', $keys);
        self::assertNotContains('breadcrumb_enabled', $keys);
    }
}
