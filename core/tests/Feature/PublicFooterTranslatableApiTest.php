<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Domain\Locale\Enums\PublicLocaleCookie;
use App\Domain\Setting\Services\SettingWriteService;
use App\Enums\PublicSiteFooterSettingKey;
use App\Enums\RoleSlug;
use App\Models\Setting;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Testing\TestResponse;
use JsonException;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

/**
 * 公開フッター（site_footer_*）の translatable 契約
 */
final class PublicFooterTranslatableApiTest extends TestCase
{
    use RefreshDatabase;

    /** {@inheritDoc} */
    protected function setUp(): void
    {
        parent::setUp();
        (new SettingWriteService)->ensureRegisteredKeysExist();
    }

    /**
     * 訪問者 Cookie 付き GET
     *
     * @param string $uri    リクエスト URI
     * @param string $locale Cookie locale
     */
    private function getJsonWithVisitorLocale(string $uri, string $locale): TestResponse
    {
        return $this->call(
            'GET',
            $uri,
            [],
            [PublicLocaleCookie::Visitor->value => $locale],
            [],
            ['HTTP_ACCEPT' => 'application/json'],
        );
    }

    /**
     * 公開多言語 ON 時はフッター 3 キーを locale マップで保存し、訪問者 locale で解決する
     *
     * @throws JsonException JSON encode failed.
     */
    public function test_public_settings_resolves_footer_by_visitor_locale(): void
    {
        $this->enablePublicI18n();
        Sanctum::actingAs(User::factory()->create(['role' => RoleSlug::Admin->value]));

        $columns = [
            [
                'title' => ['ja' => 'サービス', 'en' => 'Services'],
                'links' => [
                    [
                        'label' => ['ja' => 'お問い合わせ', 'en' => 'Contact'],
                        'href' => '/contact',
                    ],
                ],
            ],
        ];

        $this->putJson('/api/admin/settings', [
            'settings' => [
                'siteFooterDescriptionHtml' => json_encode([
                    'ja' => '<p>日本語説明</p>',
                    'en' => '<p>English description</p>',
                ], JSON_THROW_ON_ERROR),
                'siteFooterCopyrightHtml' => json_encode([
                    'ja' => '<p>© 日本</p>',
                    'en' => '<p>© EN</p>',
                ], JSON_THROW_ON_ERROR),
                'siteFooterLinkColumns' => json_encode($columns, JSON_THROW_ON_ERROR),
            ],
        ])->assertOk();

        $en = $this->getJsonWithVisitorLocale('/api/settings', 'en')->assertOk()->json();
        self::assertSame('<p>English description</p>', $en['siteFooterDescriptionHtml']);
        self::assertSame('<p>© EN</p>', $en['siteFooterCopyrightHtml']);

        $enColumns = json_decode(
            (string) $en['siteFooterLinkColumns'],
            true,
            512,
            JSON_THROW_ON_ERROR,
        );
        self::assertSame('Services', $enColumns[0]['title']);
        self::assertSame('Contact', $enColumns[0]['links'][0]['label']);

        $ja = $this->getJson('/api/settings')->assertOk()->json();
        self::assertSame('<p>日本語説明</p>', $ja['siteFooterDescriptionHtml']);
        self::assertSame('お問い合わせ', json_decode(
            (string) $ja['siteFooterLinkColumns'],
            true,
            512,
            JSON_THROW_ON_ERROR,
        )[0]['links'][0]['label']);
    }

    /**
     * 管理 GET は locale マップをそのまま返す（公開解決しない）
     *
     * @throws JsonException JSON encode failed.
     */
    public function test_admin_settings_returns_footer_locale_maps(): void
    {
        $this->enablePublicI18n();
        Sanctum::actingAs(User::factory()->create(['role' => RoleSlug::Admin->value]));

        $description = json_encode(['ja' => '日本語', 'en' => 'English'], JSON_THROW_ON_ERROR);
        $columns = json_encode([
            [
                'title' => ['ja' => 'サービス', 'en' => 'Services'],
                'links' => [
                    ['label' => ['ja' => '問合せ', 'en' => 'Contact'], 'href' => '/contact'],
                ],
            ],
        ], JSON_THROW_ON_ERROR);

        $this->putJson('/api/admin/settings', [
            'settings' => [
                'siteFooterDescriptionHtml' => $description,
                'siteFooterLinkColumns' => $columns,
            ],
        ])->assertOk();

        $admin = $this->getJson('/api/admin/settings')->assertOk()->json();
        $descriptionRow = collect($admin)->first(
            static fn (array $row): bool => ($row['key'] ?? null) === 'siteFooterDescriptionHtml',
        );
        self::assertIsArray($descriptionRow);
        self::assertSame($description, $descriptionRow['value']);

        $columnsRow = collect($admin)->first(
            static fn (array $row): bool => ($row['key'] ?? null) === 'siteFooterLinkColumns',
        );
        self::assertIsArray($columnsRow);
        self::assertSame($columns, $columnsRow['value']);
    }

    /**
     * 公開多言語 OFF 時は非主言語の link columns を拒否する
     *
     * @throws JsonException JSON encode failed.
     */
    public function test_admin_rejects_non_primary_footer_locale_when_disabled(): void
    {
        Sanctum::actingAs(User::factory()->create(['role' => RoleSlug::Admin->value]));

        $this->putJson('/api/admin/settings', [
            'settings' => [
                'siteFooterLinkColumns' => json_encode([
                    [
                        'title' => ['en' => 'Services'],
                        'links' => [
                            ['label' => 'Contact', 'href' => '/contact'],
                        ],
                    ],
                ], JSON_THROW_ON_ERROR),
            ],
        ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['settings.siteFooterLinkColumns']);

        $stored = (string) Setting::query()
            ->where('key', PublicSiteFooterSettingKey::LinkColumns->value)
            ->value('value');
        self::assertStringNotContainsString('"en"', $stored);
    }

    /**
     * 単一言語 string は従来どおり保存・公開できる
     *
     * @throws JsonException JSON encode failed.
     */
    public function test_legacy_string_footer_values_remain_compatible(): void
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
                'siteFooterDescriptionHtml' => '<p>説明</p>',
                'siteFooterCopyrightHtml' => '<p>©</p>',
                'siteFooterLinkColumns' => $columns,
            ],
        ])->assertOk();

        $public = $this->getJson('/api/settings')->assertOk()->json();
        self::assertSame('<p>説明</p>', $public['siteFooterDescriptionHtml']);
        self::assertSame(
            json_decode($columns, true, 512, JSON_THROW_ON_ERROR),
            json_decode((string) $public['siteFooterLinkColumns'], true, 512, JSON_THROW_ON_ERROR),
        );
    }
}
