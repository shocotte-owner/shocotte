<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Domain\Locale\Enums\PublicLocaleCookie;
use App\Enums\RoleSlug;
use App\Models\Setting;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Testing\TestResponse;
use JsonException;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

/**
 * サイト説明・公開メンテナンスメッセージの言語別保存と公開解決
 */
final class SitePublicCopyLocaleApiTest extends TestCase
{
    use RefreshDatabase;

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
     * 公開多言語 ON では説明と案内文を訪問者 locale で解決する。サイト名は単一のまま
     *
     * @throws JsonException JSON encode failed.
     */
    public function test_public_resolves_description_and_maintenance_message_by_locale(): void
    {
        $this->enablePublicI18n();
        Sanctum::actingAs(User::factory()->create(['role' => RoleSlug::Admin->value]));

        $this->putJson('/api/admin/settings', [
            'settings' => [
                'siteName' => '単一のサイト名',
                'siteDescription' => json_encode([
                    'ja' => '日本語の説明',
                    'en' => 'English description',
                ], JSON_THROW_ON_ERROR),
                'siteMaintenanceMessage' => json_encode([
                    'ja' => 'メンテナンス中',
                    'en' => 'Under maintenance',
                ], JSON_THROW_ON_ERROR),
            ],
        ])->assertOk();

        self::assertSame(
            '単一のサイト名',
            Setting::query()->where('key', 'site_name')->value('value'),
        );

        $en = $this->getJsonWithVisitorLocale('/api/settings', 'en')->assertOk()->json();
        self::assertSame('単一のサイト名', $en['siteName']);
        self::assertSame('English description', $en['siteDescription']);
        self::assertSame('Under maintenance', $en['siteMaintenanceMessage']);

        $ja = $this->getJson('/api/settings')->assertOk()->json();
        self::assertSame('単一のサイト名', $ja['siteName']);
        self::assertSame('日本語の説明', $ja['siteDescription']);
        self::assertSame('メンテナンス中', $ja['siteMaintenanceMessage']);

        $top = $this->getJsonWithVisitorLocale('/api/public/top', 'en')->assertOk()->json();
        self::assertSame('単一のサイト名', $top['data']['siteName']);
        self::assertSame('English description', $top['data']['siteDescription']);
    }

    /**
     * 訪問者 locale の説明が空のときはフォールバック言語を返す
     *
     * @throws JsonException JSON encode failed.
     */
    public function test_empty_visitor_locale_falls_back(): void
    {
        $this->enablePublicI18n();
        Sanctum::actingAs(User::factory()->create(['role' => RoleSlug::Admin->value]));

        $this->putJson('/api/admin/settings', [
            'settings' => [
                'siteDescription' => json_encode([
                    'ja' => '日本語の説明',
                    'en' => '',
                ], JSON_THROW_ON_ERROR),
            ],
        ])->assertOk();

        $en = $this->getJsonWithVisitorLocale('/api/settings', 'en')->assertOk()->json();
        self::assertSame('日本語の説明', $en['siteDescription']);
    }

    /**
     * いまの管理画面が送る単一文字列は、公開多言語 ON でも全言語でそのまま出る
     */
    public function test_plain_string_stays_plain_for_every_visitor_locale(): void
    {
        $this->enablePublicI18n();
        Sanctum::actingAs(User::factory()->create(['role' => RoleSlug::Admin->value]));

        $this->putJson('/api/admin/settings', [
            'settings' => [
                'siteDescription' => '単一の説明',
            ],
        ])->assertOk();

        self::assertSame(
            '単一の説明',
            Setting::query()->where('key', 'site_description')->value('value'),
        );
        self::assertSame(
            '単一の説明',
            $this->getJsonWithVisitorLocale('/api/settings', 'en')->assertOk()->json('siteDescription'),
        );
    }

    /**
     * 利用言語に無いコードと、長すぎる案内文は拒否する
     *
     * @throws JsonException JSON encode failed.
     */
    public function test_rejects_disallowed_locale_and_overlong_maintenance_message(): void
    {
        $this->enablePublicI18n();
        Sanctum::actingAs(User::factory()->create(['role' => RoleSlug::Admin->value]));

        $this->putJson('/api/admin/settings', [
            'settings' => [
                'siteDescription' => json_encode([
                    'fr' => 'Description',
                ], JSON_THROW_ON_ERROR),
            ],
        ])->assertUnprocessable()
            ->assertJsonValidationErrors(['settings.siteDescription']);

        $this->putJson('/api/admin/settings', [
            'settings' => [
                'siteMaintenanceMessage' => json_encode([
                    'ja' => str_repeat('あ', 2001),
                ], JSON_THROW_ON_ERROR),
            ],
        ])->assertUnprocessable()
            ->assertJsonValidationErrors(['settings.siteMaintenanceMessage']);
    }
}
