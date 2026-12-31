<?php

declare(strict_types=1);

namespace App\Http\Middleware;

use App\Support\E2eRuntimeGuard;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * E2E クライアントが SQLite 以外の DB に API で触れないようにする
 *
 * make test-e2e の重ね掛けや Playwright 直叩きで core が local（MySQL）のままのとき、
 * 書き込み・読み取りとも拒否して開発 DB 汚染を防ぐ
 */
class RejectNonSqliteE2eClient
{
    /**
     * リクエスト処理
     *
     * @param  Request $request HTTP リクエスト
     * @param  Closure $next    次のミドルウェア
     */
    public function handle(Request $request, Closure $next): Response
    {
        if (! E2eRuntimeGuard::isE2eClient($request)) {
            return $next($request);
        }

        if (E2eRuntimeGuard::defaultConnectionIsSqlite()) {
            return $next($request);
        }

        $connection = (string) config('database.default');

        abort(
            503,
            (string) __('admin.errors.e2e_client_sqlite_only', [
                'connection' => $connection,
            ]),
        );
    }
}
