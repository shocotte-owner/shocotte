<?php

declare(strict_types=1);

namespace App\Support;

/**
 * APP_ENV の解決とローカル開発環境かどうかの判定
 *
 * Artisan コマンドと composer フックから呼ばれる bin スクリプトの双方で同じ判定を使う。
 * Laravel 未起動時も .env から APP_ENV を読めるよう、app() 以外の解決経路を持つ
 */
final class LocalEnvironment
{
    /**
     * ローカル開発環境かどうか
     *
     * APP_ENV=local のときのみ true。本番・ステージング・testing では false で、
     * MCP 同期などローカル専用処理のゲートに使う
     */
    public static function isLocal(): bool
    {
        return self::appEnv() === 'local';
    }

    /**
     * 現在の APP_ENV 文字列を返す
     *
     * Laravel 起動済みなら app()->environment() を優先し、未起動（composer フック等）では
     * 環境変数 → core/.env の APP_ENV 行の順で解決する。いずれも取得できない場合は
     * production を返し、ローカル専用処理が誤って走らないようにする
     */
    public static function appEnv(): string
    {
        if (function_exists('app') && app()->bound('env')) {
            return (string) app()->environment();
        }

        $fromServer = getenv('APP_ENV');

        if (is_string($fromServer) && $fromServer !== '') {
            return $fromServer;
        }

        $dotEnvPath = self::dotEnvPath();

        if ($dotEnvPath !== null) {
            $parsed = self::parseAppEnvFromFile($dotEnvPath);

            if ($parsed !== null) {
                return $parsed;
            }
        }

        return 'production';
    }

    /**
     * core/.env の絶対パス（ファイルが存在するときのみ）
     */
    private static function dotEnvPath(): ?string
    {
        $base = realpath(__DIR__.'/../..');

        if ($base === false) {
            return null;
        }

        $path = $base.'/.env';

        return is_file($path) ? $path : null;
    }

    /**
     * .env から APP_ENV の値だけを読み取る（Laravel 未起動時用の最小パーサ）
     *
     * コメント行と APP_ENV 以外の行は無視する。値の前後の引用符は除去する
     *
     * @param  string $path 読み取る .env ファイルのパス.
     * @return string|null APP_ENV の値。見つからなければ null
     */
    private static function parseAppEnvFromFile(string $path): ?string
    {
        $lines = file($path, FILE_IGNORE_NEW_LINES);

        if ($lines === false) {
            return null;
        }

        foreach ($lines as $line) {
            $line = trim($line);

            if ($line === '' || str_starts_with($line, '#')) {
                continue;
            }

            if (! str_starts_with($line, 'APP_ENV=')) {
                continue;
            }

            $value = trim(substr($line, strlen('APP_ENV=')));

            return trim($value, " \t\"'");
        }

        return null;
    }
}
