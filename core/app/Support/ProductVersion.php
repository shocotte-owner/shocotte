<?php

declare(strict_types=1);

namespace App\Support;

use RuntimeException;

/**
 * 確定済みの製品版を読み込む
 */
final class ProductVersion
{
    /** 現在の製品版を返す */
    public static function current(): string
    {
        return self::readFromFile(base_path('product-version.txt'))
            ?? throw new RuntimeException('core/product-version.txt does not contain a valid product version');
    }

    /**
     * ファイルから製品版を読み込む
     *
     * @param string $path 製品版ファイルのパス
     */
    public static function readFromFile(string $path): ?string
    {
        if (! is_file($path)) {
            return null;
        }

        $version = trim((string) file_get_contents($path));
        if (preg_match('/^\d+\.\d+\.\d+$/', $version) !== 1) {
            return null;
        }

        return $version;
    }
}
