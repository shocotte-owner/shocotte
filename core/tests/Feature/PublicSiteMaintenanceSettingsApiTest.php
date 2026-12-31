<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Domain\Setting\Services\SettingWriteService;
use App\Enums\RoleSlug;
use App\Enums\SiteMaintenanceSettingKey;
use App\Models\Setting;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

/**
 * 公開サイト全体のメンテナンス設定の API 契約
 */
final class PublicSiteMaintenanceSettingsApiTest extends TestCase
{
    use RefreshDatabase;

    /** {@inheritDoc} */
    protected function setUp(): void
    {
        parent::setUp();
        (new SettingWriteService)->ensureRegisteredKeysExist();
    }

    /** GET /api/settings はスイッチ OFF と空の案内文を返す */
    public function test_public_settings_default_maintenance_off_and_message_empty(): void
    {
        $json = $this->getJson('/api/settings')->assertOk()->json();

        self::assertSame('0', $json['siteMaintenanceEnabled']);
        self::assertSame('', $json['siteMaintenanceMessage']);
    }

    /** 案内文だけではメンテナンスにならず、日本語はそのまま公開される */
    public function test_message_alone_does_not_enable_maintenance_and_keeps_multibyte_text(): void
    {
        Sanctum::actingAs(User::factory()->create(['role' => RoleSlug::Admin->value]));
        $message = "ただいまメンテナンス中です。\nご迷惑をおかけします。";

        $this->putJson('/api/admin/settings', [
            'settings' => [
                'siteMaintenanceMessage' => $message,
            ],
        ])->assertOk();

        $json = $this->getJson('/api/settings')->assertOk()->json();
        self::assertSame('0', $json['siteMaintenanceEnabled']);
        self::assertSame($message, $json['siteMaintenanceMessage']);
        self::assertSame(
            $message,
            Setting::query()->where('key', SiteMaintenanceSettingKey::Message->value)->value('value'),
        );
    }

    /** スイッチ ON と案内文は公開 API に反映され、HTML は文字列のまま返す */
    public function test_admin_can_enable_maintenance_without_interpreting_markup(): void
    {
        Sanctum::actingAs(User::factory()->create(['role' => RoleSlug::Admin->value]));
        $message = '<script>alert("x")</script> メンテナンス';

        $this->putJson('/api/admin/settings', [
            'settings' => [
                'siteMaintenanceEnabled' => '1',
                'siteMaintenanceMessage' => $message,
            ],
        ])->assertOk();

        $json = $this->getJson('/api/settings')->assertOk()->json();
        self::assertSame('1', $json['siteMaintenanceEnabled']);
        self::assertSame($message, $json['siteMaintenanceMessage']);
    }

    /** 0 と 1 以外のスイッチ、長すぎる案内文、snake キーは拒否する */
    public function test_rejects_invalid_flag_overlong_message_and_snake_keys(): void
    {
        Sanctum::actingAs(User::factory()->create(['role' => RoleSlug::Admin->value]));

        $this->putJson('/api/admin/settings', [
            'settings' => [
                'siteMaintenanceEnabled' => 'true',
            ],
        ])->assertStatus(422)
            ->assertJsonValidationErrors(['settings.siteMaintenanceEnabled']);

        $this->putJson('/api/admin/settings', [
            'settings' => [
                'site_maintenance_enabled' => '1',
            ],
        ])->assertStatus(422);

        $this->putJson('/api/admin/settings', [
            'settings' => [
                'siteMaintenanceMessage' => str_repeat('あ', SiteMaintenanceSettingKey::MESSAGE_MAX_LENGTH + 1),
            ],
        ])->assertStatus(422)
            ->assertJsonValidationErrors(['settings.siteMaintenanceMessage']);

        self::assertSame(
            '0',
            Setting::query()->where('key', SiteMaintenanceSettingKey::Enabled->value)->value('value'),
        );
    }

    /** 未認証と案内文だけの非空ではスイッチを ON にできない */
    public function test_guest_cannot_enable_maintenance(): void
    {
        $this->putJson('/api/admin/settings', [
            'settings' => [
                'siteMaintenanceEnabled' => '1',
                'siteMaintenanceMessage' => '閉じる',
            ],
        ])->assertUnauthorized();

        $json = $this->getJson('/api/settings')->assertOk()->json();
        self::assertSame('0', $json['siteMaintenanceEnabled']);
        self::assertSame('', $json['siteMaintenanceMessage']);
    }
}
