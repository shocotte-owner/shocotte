<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Http\Middleware\RejectNonSqliteE2eClient;
use App\Support\E2eRuntimeGuard;
use Illuminate\Http\Request;
use Symfony\Component\HttpKernel\Exception\HttpException;
use Tests\TestCase;

/**
 * E2E クライアントが SQLite 以外の DB で API を叩けない契約
 */
final class RejectNonSqliteE2eClientTest extends TestCase
{
    /** E2E ヘッダ付きかつ既定接続が SQLite なら通過する */
    public function test_e2e_header_allowed_on_sqlite(): void
    {
        self::assertSame('sqlite', (string) config('database.default'));

        $request = Request::create('/api/public/modules', 'GET');
        $request->headers->set(
            E2eRuntimeGuard::REQUEST_HEADER,
            E2eRuntimeGuard::REQUEST_HEADER_VALUE,
        );

        $response = app(RejectNonSqliteE2eClient::class)->handle(
            $request,
            static fn () => response('ok'),
        );

        self::assertSame('ok', $response->getContent());
    }

    /** E2E ヘッダ付きで既定接続が MySQL なら 503 */
    public function test_e2e_header_rejected_on_non_sqlite(): void
    {
        $previous = (string) config('database.default');
        config(['database.default' => 'mysql']);

        $request = Request::create('/api/public/modules', 'GET');
        $request->headers->set(
            E2eRuntimeGuard::REQUEST_HEADER,
            E2eRuntimeGuard::REQUEST_HEADER_VALUE,
        );

        try {
            app(RejectNonSqliteE2eClient::class)->handle(
                $request,
                static fn () => response('ok'),
            );
            self::fail('HttpException が投げられる想定');
        } catch (HttpException $e) {
            self::assertSame(503, $e->getStatusCode());
            self::assertStringContainsString('E2E クライアントは SQLite 以外', $e->getMessage());
        } finally {
            config(['database.default' => $previous]);
        }
    }

    /** E2E ヘッダ無しなら非 SQLite でもガードは通す */
    public function test_without_e2e_header_non_sqlite_is_not_blocked_by_guard(): void
    {
        $previous = (string) config('database.default');
        config(['database.default' => 'mysql']);

        $request = Request::create('/api/public/modules', 'GET');

        try {
            $response = app(RejectNonSqliteE2eClient::class)->handle(
                $request,
                static fn () => response('ok'),
            );
            self::assertSame('ok', $response->getContent());
        } finally {
            config(['database.default' => $previous]);
        }
    }
}
