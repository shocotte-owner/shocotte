<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Domain\Locale\Enums\PublicLocaleCookie;
use App\Domain\Setting\Services\SettingWriteService;
use App\Enums\MemberRegistrationLegalSettingKey;
use App\Enums\RoleSlug;
use App\Models\Setting;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Testing\TestResponse;
use JsonException;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

/**
 * 会員登録規約 HTML（member_registration_privacy_html / terms_html）の translatable 契約
 */
final class MemberRegistrationLegalTranslatableApiTest extends TestCase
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
     * 公開多言語 ON 時は規約 HTML を locale マップで保存し、訪問者 locale で解決する
     *
     * @throws JsonException JSON encode failed.
     */
    public function test_public_settings_resolves_legal_html_by_visitor_locale(): void
    {
        $this->enablePublicI18n();
        Sanctum::actingAs(User::factory()->create(['role' => RoleSlug::Admin->value]));

        $this->putJson('/api/admin/settings', [
            'settings' => [
                'memberRegistrationLegalEnabled' => '1',
                'memberRegistrationPrivacyHtml' => json_encode([
                    'ja' => '<p>日本語プライバシー</p>',
                    'en' => '<p>English privacy</p>',
                ], JSON_THROW_ON_ERROR),
                'memberRegistrationTermsHtml' => json_encode([
                    'ja' => '<p>日本語規約</p>',
                    'en' => '<p>English terms</p>',
                ], JSON_THROW_ON_ERROR),
            ],
        ])->assertOk();

        $en = $this->getJsonWithVisitorLocale('/api/settings', 'en')->assertOk()->json();
        self::assertSame('<p>English privacy</p>', $en['memberRegistrationPrivacyHtml']);
        self::assertSame('<p>English terms</p>', $en['memberRegistrationTermsHtml']);

        $ja = $this->getJson('/api/settings')->assertOk()->json();
        self::assertSame('<p>日本語プライバシー</p>', $ja['memberRegistrationPrivacyHtml']);
        self::assertSame('<p>日本語規約</p>', $ja['memberRegistrationTermsHtml']);
    }

    /**
     * 管理 GET は locale マップをそのまま返す（公開解決しない）
     *
     * @throws JsonException JSON encode failed.
     */
    public function test_admin_settings_returns_legal_html_locale_maps(): void
    {
        $this->enablePublicI18n();
        Sanctum::actingAs(User::factory()->create(['role' => RoleSlug::Admin->value]));

        $privacy = json_encode(['ja' => '日本語', 'en' => 'English'], JSON_THROW_ON_ERROR);

        $this->putJson('/api/admin/settings', [
            'settings' => [
                'memberRegistrationPrivacyHtml' => $privacy,
            ],
        ])->assertOk();

        $admin = $this->getJson('/api/admin/settings')->assertOk()->json();
        $privacyRow = collect($admin)->first(
            static fn (array $row): bool => ($row['key'] ?? null) === 'memberRegistrationPrivacyHtml',
        );
        self::assertIsArray($privacyRow);
        self::assertSame($privacy, $privacyRow['value']);
    }

    /**
     * 公開多言語 OFF 時は非主言語の locale マップを拒否する
     *
     * @throws JsonException JSON encode failed.
     */
    public function test_admin_rejects_non_primary_legal_locale_when_disabled(): void
    {
        Sanctum::actingAs(User::factory()->create(['role' => RoleSlug::Admin->value]));

        $this->putJson('/api/admin/settings', [
            'settings' => [
                'memberRegistrationPrivacyHtml' => json_encode([
                    'en' => '<p>English only</p>',
                ], JSON_THROW_ON_ERROR),
            ],
        ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['settings.memberRegistrationPrivacyHtml']);

        $stored = (string) Setting::query()
            ->where('key', MemberRegistrationLegalSettingKey::PrivacyHtml->value)
            ->value('value');
        self::assertStringNotContainsString('"en"', $stored);
    }

    /**
     * 単一言語 string は従来どおり保存・公開できる
     */
    public function test_legacy_string_legal_html_values_remain_compatible(): void
    {
        Sanctum::actingAs(User::factory()->create(['role' => RoleSlug::Admin->value]));

        $this->putJson('/api/admin/settings', [
            'settings' => [
                'memberRegistrationLegalEnabled' => '1',
                'memberRegistrationPrivacyHtml' => '<p>Privacy</p>',
                'memberRegistrationTermsHtml' => '<p>Terms</p>',
            ],
        ])->assertOk();

        $public = $this->getJson('/api/settings')->assertOk()->json();
        self::assertSame('<p>Privacy</p>', $public['memberRegistrationPrivacyHtml']);
        self::assertSame('<p>Terms</p>', $public['memberRegistrationTermsHtml']);
        self::assertSame('1', $public['memberRegistrationLegalRequired']);
    }

    /**
     * 主言語が空の locale マップだけでは legal required にならない
     *
     * @throws JsonException JSON encode failed.
     */
    public function test_legal_required_false_when_primary_locale_html_empty(): void
    {
        $this->enablePublicI18n([
            'public_locales' => 'ja,en',
            'public_primary_locale' => 'ja',
            'public_fallback_locale' => 'ja',
        ]);

        Sanctum::actingAs(User::factory()->create(['role' => RoleSlug::Admin->value]));

        $this->putJson('/api/admin/settings', [
            'settings' => [
                'memberRegistrationLegalEnabled' => '1',
                'memberRegistrationPrivacyHtml' => json_encode([
                    'ja' => '<p></p>',
                    'en' => '<p>English privacy</p>',
                ], JSON_THROW_ON_ERROR),
                'memberRegistrationTermsHtml' => json_encode([
                    'ja' => '<p>日本語規約</p>',
                    'en' => '<p>English terms</p>',
                ], JSON_THROW_ON_ERROR),
            ],
        ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['settings.memberRegistrationPrivacyHtml']);
    }

    /**
     * 公開多言語 ON 時はメンテナンスメッセージを訪問者 locale で解決する
     *
     * @throws JsonException JSON encode failed.
     */
    public function test_public_settings_resolves_maintenance_message_by_visitor_locale(): void
    {
        $this->enablePublicI18n();
        Sanctum::actingAs(User::factory()->create(['role' => RoleSlug::Admin->value]));

        $this->putJson('/api/admin/settings', [
            'settings' => [
                'memberMaintenanceMessage' => json_encode([
                    'ja' => '日本語メンテナンス',
                    'en' => 'English maintenance',
                ], JSON_THROW_ON_ERROR),
            ],
        ])->assertOk();

        $en = $this->getJsonWithVisitorLocale('/api/settings', 'en')->assertOk()->json();
        self::assertSame('English maintenance', $en['memberMaintenanceMessage']);

        $ja = $this->getJson('/api/settings')->assertOk()->json();
        self::assertSame('日本語メンテナンス', $ja['memberMaintenanceMessage']);
    }

    /**
     * 公開多言語 OFF 時は非主言語のメンテナンスメッセージを拒否する
     *
     * @throws JsonException JSON encode failed.
     */
    public function test_admin_rejects_non_primary_maintenance_locale_when_disabled(): void
    {
        Sanctum::actingAs(User::factory()->create(['role' => RoleSlug::Admin->value]));

        $this->putJson('/api/admin/settings', [
            'settings' => [
                'memberMaintenanceMessage' => json_encode([
                    'en' => 'English only',
                ], JSON_THROW_ON_ERROR),
            ],
        ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['settings.memberMaintenanceMessage']);

        $stored = (string) Setting::query()
            ->where('key', 'member_maintenance_message')
            ->value('value');
        self::assertStringNotContainsString('"en"', $stored);
    }
}
