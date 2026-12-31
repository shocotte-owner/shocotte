<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Domain\Locale\Enums\PublicLocaleCookie;
use App\Domain\Locale\Enums\PublicLocaleHeader;
use App\Domain\Locale\Enums\PublicLocaleSettingKey;
use App\Domain\Setting\Services\SettingWriteService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/** GET /api/public/i18n */
final class PublicI18nApiTest extends TestCase
{
    use RefreshDatabase;

    /** 公開多言語 OFF 時は ja 単言語メタを返す */
    public function test_public_i18n_disabled_returns_single_ja_locale(): void
    {
        $response = $this->getJson('/api/public/i18n')->assertOk();

        $response->assertJson([
            'locale' => 'ja',
            'i18nEnabled' => false,
            'primaryLocale' => 'ja',
            'fallbackLocale' => 'ja',
        ]);

        $available = $response->json('availableLocales');
        self::assertIsArray($available);
        self::assertCount(1, $available);
        self::assertSame('ja', $available[0]['code']);
    }

    /** 公開多言語 ON 時は設定した locale 一覧を返す */
    public function test_public_i18n_enabled_returns_configured_locales(): void
    {
        $this->enablePublicI18n();

        $response = $this->getJson('/api/public/i18n')->assertOk();

        $response->assertJsonPath('i18nEnabled', true);
        $response->assertJsonPath('locale', 'ja');
        $response->assertJsonPath('primaryLocale', 'ja');

        $codes = array_column($response->json('availableLocales'), 'code');
        self::assertSame(['ja', 'en'], $codes);
    }

    /** Cookie の locale が公開多言語 ON 時に優先される */
    public function test_cookie_locale_is_resolved_when_public_i18n_enabled(): void
    {
        $this->enablePublicI18n();

        $response = $this->call(
            'GET',
            '/api/public/i18n',
            [],
            [PublicLocaleCookie::Visitor->value => 'en'],
            [],
            ['HTTP_ACCEPT' => 'application/json'],
        );

        $response->assertOk();
        $response->assertJsonPath('locale', 'en');
    }

    /** 未対応 Cookie は主言語へフォールバックする */
    public function test_invalid_cookie_falls_back_to_primary_locale(): void
    {
        $this->enablePublicI18n();

        $response = $this->call(
            'GET',
            '/api/public/i18n',
            [],
            [PublicLocaleCookie::Visitor->value => 'fr'],
            [],
            ['HTTP_ACCEPT' => 'application/json'],
        );

        $response->assertOk();
        $response->assertJsonPath('locale', 'ja');
    }

    /** 公開多言語 OFF 時は Cookie を無視する */
    public function test_cookie_is_ignored_when_public_i18n_disabled(): void
    {
        $response = $this->call(
            'GET',
            '/api/public/i18n',
            [],
            [PublicLocaleCookie::Visitor->value => 'en'],
            [],
            ['HTTP_ACCEPT' => 'application/json'],
        );

        $response->assertOk();
        $response->assertJsonPath('locale', 'ja');
    }

    /** public_i18n_enabled が OFF のとき locale 設定だけでは有効化されない */
    public function test_locales_without_enabled_flag_stays_single_ja(): void
    {
        $writer = new SettingWriteService;
        $writer->ensureRegisteredKeysExist();
        $writer->saveValues([
            PublicLocaleSettingKey::Enabled->value => '0',
            PublicLocaleSettingKey::Locales->value => 'ja,en',
            PublicLocaleSettingKey::Primary->value => 'ja',
            PublicLocaleSettingKey::Fallback->value => 'ja',
        ]);

        $response = $this->getJson('/api/public/i18n')->assertOk();

        $response->assertJsonPath('i18nEnabled', false);
        self::assertCount(1, $response->json('availableLocales'));
    }

    /** パス由来ヘッダは Cookie より優先される */
    public function test_header_locale_wins_over_cookie(): void
    {
        $this->enablePublicI18n();

        $response = $this->call(
            'GET',
            '/api/public/i18n',
            [],
            [PublicLocaleCookie::Visitor->value => 'ja'],
            [],
            [
                'HTTP_ACCEPT' => 'application/json',
                'HTTP_X_SHOCOTTE_PUBLIC_LOCALE' => 'en',
            ],
        );

        $response->assertOk();
        $response->assertJsonPath('locale', 'en');
    }

    /** クエリ locale は解決に使わない */
    public function test_query_locale_is_ignored(): void
    {
        $this->enablePublicI18n();

        $response = $this->getJson('/api/public/i18n?locale=en')->assertOk();

        $response->assertJsonPath('locale', 'ja');
    }

    /** 未対応ヘッダは Cookie に落とす */
    public function test_invalid_header_falls_through_to_cookie(): void
    {
        $this->enablePublicI18n();

        $response = $this->call(
            'GET',
            '/api/public/i18n',
            ['locale' => 'ja'],
            [PublicLocaleCookie::Visitor->value => 'en'],
            [],
            [
                'HTTP_ACCEPT' => 'application/json',
                'HTTP_X_SHOCOTTE_PUBLIC_LOCALE' => 'fr',
            ],
        );

        $response->assertOk();
        $response->assertJsonPath('locale', 'en');
    }

    /** 公開多言語 OFF 時はヘッダを無視する */
    public function test_header_is_ignored_when_public_i18n_disabled(): void
    {
        $response = $this->getJson('/api/public/i18n', [
            PublicLocaleHeader::Visitor->value => 'en',
        ])->assertOk();

        $response->assertJsonPath('locale', 'ja');
    }
}
