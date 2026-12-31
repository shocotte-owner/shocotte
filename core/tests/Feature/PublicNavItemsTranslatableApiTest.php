<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Domain\Locale\Enums\PublicLocaleCookie;
use App\Domain\Setting\Services\SettingWriteService;
use App\Enums\RoleSlug;
use App\Models\Setting;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Testing\TestResponse;
use JsonException;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

/**
 * 公開ナビ（nav_items）の label translatable 契約
 */
final class PublicNavItemsTranslatableApiTest extends TestCase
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
     * 公開多言語 ON 時は label locale マップを保存し、訪問者 locale で解決する
     *
     * @throws JsonException JSON encode failed.
     */
    public function test_public_settings_resolves_nav_labels_by_visitor_locale(): void
    {
        $this->enablePublicI18n();
        Sanctum::actingAs(User::factory()->create(['role' => RoleSlug::Admin->value]));

        $nav = [
            [
                'type' => 'link',
                'label' => ['ja' => 'ホーム', 'en' => 'Home'],
                'href' => '/',
            ],
            [
                'type' => 'dropdown',
                'label' => ['ja' => 'サイト情報', 'en' => 'About'],
                'children' => [
                    [
                        'type' => 'link',
                        'label' => ['ja' => 'このサイトについて', 'en' => 'About us'],
                        'href' => '/about',
                    ],
                ],
            ],
        ];

        $this->putJson('/api/admin/settings', [
            'settings' => [
                'navItems' => json_encode($nav, JSON_THROW_ON_ERROR),
            ],
        ])->assertOk();

        $enNav = json_decode(
            (string) $this->getJsonWithVisitorLocale('/api/settings', 'en')
                ->assertOk()
                ->json('navItems'),
            true,
            512,
            JSON_THROW_ON_ERROR,
        );
        self::assertSame('Home', $enNav[0]['label']);
        self::assertSame('About', $enNav[1]['label']);
        self::assertSame('About us', $enNav[1]['children'][0]['label']);

        $jaNav = json_decode(
            (string) $this->getJson('/api/settings')->assertOk()->json('navItems'),
            true,
            512,
            JSON_THROW_ON_ERROR,
        );
        self::assertSame('ホーム', $jaNav[0]['label']);
    }

    /**
     * 管理 GET は locale マップをそのまま返す（公開解決しない）
     *
     * @throws JsonException JSON encode failed.
     */
    public function test_admin_settings_returns_nav_label_locale_maps(): void
    {
        $this->enablePublicI18n();
        Sanctum::actingAs(User::factory()->create(['role' => RoleSlug::Admin->value]));

        $encoded = json_encode([
            [
                'type' => 'link',
                'label' => ['ja' => 'ホーム', 'en' => 'Home'],
                'href' => '/',
            ],
        ], JSON_THROW_ON_ERROR);

        $this->putJson('/api/admin/settings', [
            'settings' => ['navItems' => $encoded],
        ])->assertOk();

        $admin = $this->getJson('/api/admin/settings')->assertOk()->json();
        $navRow = collect($admin)->first(
            static fn (array $row): bool => ($row['key'] ?? null) === 'navItems',
        );
        self::assertIsArray($navRow);
        self::assertSame($encoded, $navRow['value']);
    }

    /**
     * 公開多言語 OFF 時は非主言語の label locale マップを拒否する
     *
     * @throws JsonException JSON encode failed.
     */
    public function test_admin_rejects_non_primary_nav_label_locale_when_disabled(): void
    {
        Sanctum::actingAs(User::factory()->create(['role' => RoleSlug::Admin->value]));

        $this->putJson('/api/admin/settings', [
            'settings' => [
                'navItems' => json_encode([
                    [
                        'type' => 'link',
                        'label' => ['en' => 'Home'],
                        'href' => '/',
                    ],
                ], JSON_THROW_ON_ERROR),
            ],
        ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['settings.navItems']);

        $stored = (string) Setting::query()->where('key', 'nav_items')->value('value');
        self::assertStringNotContainsString('"en"', $stored);
    }

    /**
     * 単一言語 string label は従来どおり保存・公開できる
     *
     * @throws JsonException JSON encode failed.
     */
    public function test_legacy_string_nav_labels_remain_compatible(): void
    {
        Sanctum::actingAs(User::factory()->create(['role' => RoleSlug::Admin->value]));

        $encoded = json_encode([
            ['type' => 'link', 'label' => 'ホーム', 'href' => '/'],
        ], JSON_THROW_ON_ERROR);

        $this->putJson('/api/admin/settings', [
            'settings' => ['navItems' => $encoded],
        ])->assertOk();

        $public = json_decode(
            (string) $this->getJson('/api/settings')->assertOk()->json('navItems'),
            true,
            512,
            JSON_THROW_ON_ERROR,
        );
        self::assertSame('ホーム', $public[0]['label']);
    }
}
