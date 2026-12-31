<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Http\Middleware\SetAdminLocale;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Request;
use Tests\TestCase;

/**
 * {@see SetAdminLocale} が管理 API パスごとに app ロケールを切り替える契約を固定する
 */
final class SetAdminLocaleMiddlewareTest extends TestCase
{
    use RefreshDatabase;

    /** {@inheritDoc} */
    protected function setUp(): void
    {
        parent::setUp();
        app()->setLocale('ja');
    }

    /** 管理 API では APP_LOCALE がゲストの default になる */
    public function test_admin_api_uses_app_locale_for_guest(): void
    {
        config(['app.admin_default_locale' => 'en']);
        $request = Request::create('/api/admin/login', 'POST');
        $middleware = app(SetAdminLocale::class);
        $middleware->handle($request, fn () => response('ok'));

        self::assertSame('en', app()->getLocale());
    }

    /** 管理 API ではバックエンド利用可ユーザの admin_locale が優先される */
    public function test_admin_api_uses_user_admin_locale_when_set(): void
    {
        config(['app.admin_default_locale' => 'ja']);
        $user = User::factory()->editor()->create(['admin_locale' => 'en']);
        $request = Request::create('/api/admin/pages', 'GET');
        $request->setUserResolver(static fn () => $user);
        $middleware = app(SetAdminLocale::class);
        $middleware->handle($request, fn () => response('ok'));

        self::assertSame('en', app()->getLocale());
    }

    /** 会員 API では Admin locale ミドルウェアはロケールを変更しない */
    public function test_member_api_does_not_change_locale(): void
    {
        config(['app.admin_default_locale' => 'en']);
        app()->setLocale('ja');

        $request = Request::create('/api/member/login', 'POST');
        $middleware = app(SetAdminLocale::class);
        $middleware->handle($request, fn () => response('ok'));

        self::assertSame('ja', app()->getLocale());
    }
}
