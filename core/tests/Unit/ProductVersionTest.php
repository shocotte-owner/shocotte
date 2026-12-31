<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Support\ProductVersion;
use Tests\TestCase;

/**
 * 製品版の読み込み
 */
final class ProductVersionTest extends TestCase
{
    /** 現在版は正本ファイルから読み込む */
    public function test_current_reads_canonical_version_file(): void
    {
        self::assertSame(
            trim((string) file_get_contents(base_path('product-version.txt'))),
            ProductVersion::current(),
        );
    }

    /** 製品版ファイルの改行を除いて読み込む */
    public function test_reads_stamped_version(): void
    {
        $path = tempnam(sys_get_temp_dir(), 'product-version-');
        self::assertIsString($path);
        file_put_contents($path, "2.3.4\n");

        try {
            self::assertSame('2.3.4', ProductVersion::readFromFile($path));
        } finally {
            unlink($path);
        }
    }

    /** 存在しないファイルと不正な版を拒否する */
    public function test_rejects_missing_or_invalid_version(): void
    {
        $missing = sys_get_temp_dir().'/missing-product-version-'.bin2hex(random_bytes(8));
        self::assertNull(ProductVersion::readFromFile($missing));

        $path = tempnam(sys_get_temp_dir(), 'product-version-');
        self::assertIsString($path);
        file_put_contents($path, '1.00');

        try {
            self::assertNull(ProductVersion::readFromFile($path));
        } finally {
            unlink($path);
        }
    }
}
