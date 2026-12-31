<?php

declare(strict_types=1);

namespace App\Support;

use RuntimeException;

/**
 * テーマ連携用 web ディレクトリの絶対パス解決
 */
final class ThemeWebPath
{
    /**
     * SHOCOTTE_WEB_PATH（未設定時は core の兄弟 ../web）を解決する
     */
    public static function resolve(): string
    {
        $configured = trim((string) config('shocotte.theme.web_path', ''));
        if ($configured !== '') {
            return $configured;
        }

        $candidate = realpath(base_path('../web'));

        return $candidate !== false ? $candidate : '';
    }

    /**
     * 存在する Web ディレクトリをシンボリックリンク解決後の絶対パスにする
     *
     * @param string $webPath Web ディレクトリ
     *
     * @throws RuntimeException Web ディレクトリが存在しない場合
     */
    public static function canonicalDirectory(string $webPath): string
    {
        $resolved = realpath($webPath);
        if ($resolved === false || ! is_dir($resolved)) {
            throw new RuntimeException('Web source directory not found.');
        }

        return $resolved;
    }
}
