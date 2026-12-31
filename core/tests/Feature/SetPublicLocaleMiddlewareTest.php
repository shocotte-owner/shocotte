<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Domain\Locale\Enums\PublicLocaleCookie;
use App\Domain\Locale\Enums\PublicLocaleHeader;
use App\Http\Middleware\SetPublicLocale;
use App\Models\User;
use Exception;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Request;
use Tests\TestCase;

/**
 * {@see SetPublicLocale} が会員・公開フォーム・EC 公開 API で Public locale を適用する契約を固定する
 */
final class SetPublicLocaleMiddlewareTest extends TestCase
{
    use RefreshDatabase;

    /** {@inheritDoc} */
    protected function setUp(): void
    {
        parent::setUp();
        app()->setLocale('en');
    }

    /** 会員 API では Public locale（現状 ja）を適用する
     *
     * @throws Exception 失敗した場合.
     */
    public function test_member_api_applies_public_locale(): void
    {
        config(['app.admin_default_locale' => 'en']);

        $request = Request::create('/api/member/login', 'POST');
        $middleware = app(SetPublicLocale::class);
        $middleware->handle($request, fn () => response('ok'));

        self::assertSame('ja', app()->getLocale());
    }

    /** 公開フォーム API でも Public locale（現状 ja）を適用する
     *
     * @throws Exception 失敗した場合.
     */
    public function test_public_forms_api_applies_public_locale(): void
    {
        config(['app.admin_default_locale' => 'en']);

        $request = Request::create('/api/forms/contact', 'POST');
        $middleware = app(SetPublicLocale::class);
        $middleware->handle($request, fn () => response('ok'));

        self::assertSame('ja', app()->getLocale());
        self::assertSame(':attributeは必須です。', __('validation.required'));
    }

    /** EC 公開 API でも Public locale（現状 ja）を適用する
     *
     * @throws Exception 失敗した場合.
     */
    public function test_public_ec_api_applies_public_locale(): void
    {
        config(['app.admin_default_locale' => 'en']);

        $request = Request::create('/api/public/ec/cart', 'GET');
        $middleware = app(SetPublicLocale::class);
        $middleware->handle($request, fn () => response('ok'));

        self::assertSame('ja', app()->getLocale());
    }

    /** 公開多言語 ON 時は Cookie の locale を会員 API に適用する
     *
     * @throws Exception 失敗した場合.
     */
    public function test_member_api_uses_cookie_locale_when_public_i18n_enabled(): void
    {
        $this->enablePublicI18n();

        $request = Request::create('/api/member/login', 'POST');
        $request->cookies->set(PublicLocaleCookie::Visitor->value, 'en');
        $middleware = app(SetPublicLocale::class);
        $middleware->handle($request, fn () => response('ok'));

        self::assertSame('en', app()->getLocale());
    }

    /** 公開多言語 ON 時はパス由来ヘッダが Cookie より優先される
     *
     * @throws Exception 失敗した場合.
     */
    public function test_member_api_header_wins_over_cookie_when_public_i18n_enabled(): void
    {
        $this->enablePublicI18n();

        $request = Request::create('/api/member/login', 'POST');
        $request->headers->set(PublicLocaleHeader::Visitor->value, 'en');
        $request->cookies->set(PublicLocaleCookie::Visitor->value, 'ja');
        $middleware = app(SetPublicLocale::class);
        $middleware->handle($request, fn () => response('ok'));

        self::assertSame('en', app()->getLocale());
    }

    /** 管理 API では Public locale ミドルウェアはロケールを変更しない
     *
     * @throws Exception 失敗した場合.
     */
    public function test_admin_api_does_not_change_locale(): void
    {
        app()->setLocale('en');

        $user = User::factory()->editor()->create(['admin_locale' => 'ja']);
        $request = Request::create('/api/admin/pages', 'GET');
        $request->setUserResolver(static fn () => $user);
        $middleware = app(SetPublicLocale::class);
        $middleware->handle($request, fn () => response('ok'));

        self::assertSame('en', app()->getLocale());
    }
}
