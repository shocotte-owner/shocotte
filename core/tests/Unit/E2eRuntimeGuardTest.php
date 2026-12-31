<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Support\E2eRuntimeGuard;
use Illuminate\Http\Request;
use RuntimeException;
use Tests\TestCase;

/** {@see E2eRuntimeGuard} の E2E クライアント判定と e2e 環境 SQLite 必須 */
final class E2eRuntimeGuardTest extends TestCase
{
    /** ヘッダ X-Shocotte-E2e: 1 を E2E クライアントと判定する */
    public function test_detects_e2e_header(): void
    {
        $request = Request::create('/api/admin/articles', 'GET');
        $request->headers->set(E2eRuntimeGuard::REQUEST_HEADER, E2eRuntimeGuard::REQUEST_HEADER_VALUE);

        self::assertTrue(E2eRuntimeGuard::isE2eClient($request));
    }

    /** User-Agent に Playwright を含む場合も E2E クライアントと判定する */
    public function test_detects_playwright_user_agent(): void
    {
        $request = Request::create('/api/admin/articles', 'GET');
        $request->headers->set('User-Agent', 'Mozilla/5.0 Playwright');

        self::assertTrue(E2eRuntimeGuard::isE2eClient($request));
    }

    /** 通常ブラウザは E2E クライアントではない */
    public function test_normal_browser_is_not_e2e_client(): void
    {
        $request = Request::create('/api/admin/articles', 'GET');
        $request->headers->set('User-Agent', 'Mozilla/5.0 Chrome/120.0.0.0');

        self::assertFalse(E2eRuntimeGuard::isE2eClient($request));
    }

    /** testing 環境では e2e 用 SQLite アサートをスキップする */
    public function test_assert_skips_outside_e2e_environment(): void
    {
        self::assertTrue(app()->environment('testing'));
        E2eRuntimeGuard::assertE2eEnvironmentUsesSqlite();
        self::assertTrue(true);
    }

    /** APP_ENV=e2e かつ非 SQLite なら例外になる */
    public function test_assert_rejects_non_sqlite_when_e2e(): void
    {
        $previousEnv = $this->app['env'];
        $previousDefault = (string) config('database.default');

        $this->app['env'] = 'e2e';
        config(['database.default' => 'mysql']);

        try {
            E2eRuntimeGuard::assertE2eEnvironmentUsesSqlite();
            self::fail('RuntimeException が投げられる想定');
        } catch (RuntimeException $e) {
            self::assertStringContainsString('APP_ENV=e2e は SQLite のみ許可', $e->getMessage());
        } finally {
            $this->app['env'] = $previousEnv;
            config(['database.default' => $previousDefault]);
        }
    }
}
