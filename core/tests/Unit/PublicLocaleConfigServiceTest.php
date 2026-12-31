<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Domain\Locale\Enums\PublicLocaleCookie;
use App\Domain\Locale\Enums\PublicLocaleHeader;
use App\Domain\Locale\Enums\PublicLocaleSettingKey;
use App\Domain\Locale\Services\PublicLocaleConfigService;
use App\Domain\Setting\Services\SettingWriteService;
use Illuminate\Contracts\Container\BindingResolutionException;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Request;
use Tests\TestCase;

/** {@see PublicLocaleConfigService} */
final class PublicLocaleConfigServiceTest extends TestCase
{
    use RefreshDatabase;

    /** 公開多言語 OFF でも public_locales に載るコードを返す */
    public function test_declared_locale_codes_ignore_i18n_toggle(): void
    {
        (new SettingWriteService)->ensureRegisteredKeysExist();
        (new SettingWriteService)->saveValues([
            PublicLocaleSettingKey::Enabled->value => '0',
            PublicLocaleSettingKey::Locales->value => 'ja,en',
        ]);

        $service = $this->app->make(PublicLocaleConfigService::class);

        self::assertFalse($service->isMultilingualEnabled());
        self::assertSame(['ja'], $service->configuredLocaleCodes());
        self::assertSame(['ja', 'en'], $service->declaredLocaleCodes());
    }

    /** Cookie から locale を解決する
     *
     * @throws BindingResolutionException コンテナ解決に失敗した場合
     */
    public function test_resolve_from_request_cookie_when_public_i18n_enabled(): void
    {
        $this->enablePublicI18n();

        $request = Request::create('/api/public/i18n', 'GET');
        $request->cookies->set(PublicLocaleCookie::Visitor->value, 'en');

        $service = $this->app->make(PublicLocaleConfigService::class);

        self::assertSame('en', $service->resolveFromRequest($request));
    }

    /** パス由来ヘッダは Cookie より優先する
     *
     * @throws BindingResolutionException コンテナ解決に失敗した場合
     */
    public function test_header_wins_over_cookie(): void
    {
        $this->enablePublicI18n();

        $request = Request::create('/api/public/i18n', 'GET');
        $request->headers->set(PublicLocaleHeader::Visitor->value, 'en');
        $request->cookies->set(PublicLocaleCookie::Visitor->value, 'ja');

        $service = $this->app->make(PublicLocaleConfigService::class);

        self::assertSame('en', $service->resolveFromRequest($request));
    }

    /** 未対応ヘッダは無視して Cookie を使う
     *
     * @throws BindingResolutionException コンテナ解決に失敗した場合
     */
    public function test_invalid_header_falls_through_to_cookie(): void
    {
        $this->enablePublicI18n();

        $request = Request::create('/api/public/i18n', 'GET');
        $request->headers->set(PublicLocaleHeader::Visitor->value, 'fr');
        $request->cookies->set(PublicLocaleCookie::Visitor->value, 'en');

        $service = $this->app->make(PublicLocaleConfigService::class);

        self::assertSame('en', $service->resolveFromRequest($request));
    }

    /** 未対応 Cookie は主言語へ落とす（辞書フォールバック ja ではない）
     *
     * @throws BindingResolutionException コンテナ解決に失敗した場合
     */
    public function test_invalid_cookie_uses_primary_not_dictionary_fallback(): void
    {
        $this->enablePublicI18n([
            PublicLocaleSettingKey::Primary->value => 'en',
            PublicLocaleSettingKey::Fallback->value => 'ja',
        ]);

        $request = Request::create('/api/public/i18n', 'GET');
        $request->cookies->set(PublicLocaleCookie::Visitor->value, 'fr');

        $service = $this->app->make(PublicLocaleConfigService::class);

        self::assertSame('en', $service->resolveFromRequest($request));
    }

    /** クエリ locale はヘッダ・Cookie が無くても見ない
     *
     * @throws BindingResolutionException コンテナ解決に失敗した場合
     */
    public function test_query_locale_is_ignored(): void
    {
        $this->enablePublicI18n();

        $request = Request::create('/api/public/i18n', 'GET', ['locale' => 'en']);

        $service = $this->app->make(PublicLocaleConfigService::class);

        self::assertSame('ja', $service->resolveFromRequest($request));
    }

    /** クエリはヘッダと食い違っても無視する
     *
     * @throws BindingResolutionException コンテナ解決に失敗した場合
     */
    public function test_query_does_not_override_header(): void
    {
        $this->enablePublicI18n();

        $request = Request::create('/api/public/i18n', 'GET', ['locale' => 'ja']);
        $request->headers->set(PublicLocaleHeader::Visitor->value, 'en');

        $service = $this->app->make(PublicLocaleConfigService::class);

        self::assertSame('en', $service->resolveFromRequest($request));
    }

    /** 公開多言語 OFF 時はヘッダも Cookie も無視する
     *
     * @throws BindingResolutionException コンテナ解決に失敗した場合
     */
    public function test_header_is_ignored_when_public_i18n_disabled(): void
    {
        $request = Request::create('/api/public/i18n', 'GET');
        $request->headers->set(PublicLocaleHeader::Visitor->value, 'en');
        $request->cookies->set(PublicLocaleCookie::Visitor->value, 'en');

        $service = $this->app->make(PublicLocaleConfigService::class);

        self::assertSame('ja', $service->resolveFromRequest($request));
    }
}
