<?php

declare(strict_types=1);

namespace App\Support;

use Illuminate\Http\Request;
use RuntimeException;

/**
 * E2E（Playwright）が開発 MySQL に書かないための判定
 *
 * Playwright は {@see self::REQUEST_HEADER} を付与する。core はヘッダ付きかつ
 * 既定 DB が SQLite 以外なら API を拒否する。APP_ENV=e2e 起動時は SQLite 必須
 */
final class E2eRuntimeGuard
{
    /** Playwright が付与するリクエストヘッダ名 */
    public const string REQUEST_HEADER = 'X-Shocotte-E2e';

    /** {@see REQUEST_HEADER} の期待値 */
    public const string REQUEST_HEADER_VALUE = '1';

    /**
     * E2E クライアントからのリクエストか（ヘッダまたは Playwright UA）
     *
     * @param Request $request HTTP リクエスト
     */
    public static function isE2eClient(Request $request): bool
    {
        if ($request->headers->get(self::REQUEST_HEADER) === self::REQUEST_HEADER_VALUE) {
            return true;
        }

        $userAgent = (string) $request->userAgent();

        return str_contains($userAgent, 'Playwright');
    }

    /**
     * 既定 DB 接続が SQLite か
     */
    public static function defaultConnectionIsSqlite(): bool
    {
        return (string) config('database.default') === 'sqlite';
    }

    /**
     * APP_ENV=e2e のとき既定接続が SQLite でなければ例外を投げる
     *
     * @throws RuntimeException 接続が SQLite でない場合
     */
    public static function assertE2eEnvironmentUsesSqlite(): void
    {
        if (! app()->environment('e2e')) {
            return;
        }

        if (self::defaultConnectionIsSqlite()) {
            return;
        }

        $connection = (string) config('database.default');
        $database = (string) config('database.connections.'.$connection.'.database');

        throw new RuntimeException(
            __('admin.errors.e2e_sqlite_only', [
                'connection' => $connection,
                'database' => $database,
            ]),
        );
    }
}
