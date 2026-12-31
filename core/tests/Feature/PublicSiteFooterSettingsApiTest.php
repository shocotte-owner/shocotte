<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Domain\Setting\Services\SettingWriteService;
use App\Enums\RoleSlug;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use JsonException;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

/**
 * 公開サイトフッター設定の API 契約
 */
final class PublicSiteFooterSettingsApiTest extends TestCase
{
    use RefreshDatabase;

    /** {@inheritDoc} */
    protected function setUp(): void
    {
        parent::setUp();
        (new SettingWriteService)->ensureRegisteredKeysExist();
    }

    /** GET /api/settings にフッター 3 キーが camelCase で含まれる */
    public function test_public_settings_exposes_footer_keys(): void
    {
        $response = $this->getJson('/api/settings')->assertOk();
        $json = $response->json();

        self::assertArrayHasKey('siteFooterDescriptionHtml', $json);
        self::assertArrayHasKey('siteFooterCopyrightHtml', $json);
        self::assertArrayHasKey('siteFooterLinkColumns', $json);
        self::assertSame('', $json['siteFooterDescriptionHtml']);
        self::assertSame('', $json['siteFooterCopyrightHtml']);
        self::assertSame('[]', $json['siteFooterLinkColumns']);
    }

    /** 管理者がフッター設定を保存すると公開 API に反映される
     *
     * @throws JsonException JSON encode failed.
     */
    public function test_admin_can_update_footer_settings_and_public_api_reflects(): void
    {
        Sanctum::actingAs(User::factory()->create(['role' => RoleSlug::Admin->value]));

        $columns = json_encode([
            [
                'title' => 'サービス',
                'links' => [
                    ['label' => 'お問い合わせ', 'href' => '/contact'],
                ],
            ],
        ], JSON_THROW_ON_ERROR);

        $this->putJson('/api/admin/settings', [
            'settings' => [
                'siteFooterDescriptionHtml' => '<p>フッター説明</p>',
                'siteFooterCopyrightHtml' => '<p>© E2E Corp</p>',
                'siteFooterLinkColumns' => $columns,
            ],
        ])->assertOk();

        $json = $this->getJson('/api/settings')->assertOk()->json();
        self::assertSame('<p>フッター説明</p>', $json['siteFooterDescriptionHtml']);
        self::assertSame('<p>© E2E Corp</p>', $json['siteFooterCopyrightHtml']);
        self::assertSame(
            json_decode($columns, true, 512, JSON_THROW_ON_ERROR),
            json_decode((string) $json['siteFooterLinkColumns'], true, 512, JSON_THROW_ON_ERROR),
        );
    }

    /** 未登録キーは 422 で拒否する */
    public function test_admin_footer_update_rejects_unknown_keys(): void
    {
        Sanctum::actingAs(User::factory()->create(['role' => RoleSlug::Admin->value]));

        $this->putJson('/api/admin/settings', [
            'settings' => [
                'siteFooterUnknown' => 'x',
                'siteFooterCopyrightHtml' => '<p>OK</p>',
            ],
        ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['settings.siteFooterUnknown']);

        $this->assertDatabaseMissing('settings', ['key' => 'site_footer_unknown']);
    }
}
