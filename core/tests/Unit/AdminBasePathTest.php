<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Support\AdminBasePath;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\TestCase;

/**
 * 管理画面ベースパス（SHOCOTTE_ADMIN_PATH）の解決
 */
final class AdminBasePathTest extends TestCase
{
    /** 未設定相当の既定値は admin */
    public function test_default_path_is_admin(): void
    {
        config(['shocotte.admin_path' => 'admin']);

        $this->assertSame('admin', (new AdminBasePath)->path());
    }

    /** 有効なカスタム path を返す */
    public function test_custom_path_is_returned(): void
    {
        config(['shocotte.admin_path' => 'obscure-cms']);

        $this->assertSame('obscure-cms', (new AdminBasePath)->path());
    }

    /** 大文字を含む path は小文字に正規化する */
    public function test_path_is_normalized_to_lowercase(): void
    {
        config(['shocotte.admin_path' => 'My-CMS']);

        $this->assertSame('my-cms', (new AdminBasePath)->path());
    }

    /**
     * 不正・予約 path は admin にフォールバックする
     *
     * @param  string $raw      設定値
     * @param  string $expected 期待される解決結果
     */
    #[DataProvider('invalidPathProvider')]
    public function test_invalid_or_reserved_falls_back_to_admin(string $raw, string $expected): void
    {
        config(['shocotte.admin_path' => $raw]);

        $this->assertSame($expected, (new AdminBasePath)->path());
    }

    /**
     * @return array<string, array{0: string, 1: string}>
     */
    public static function invalidPathProvider(): array
    {
        return [
            'empty' => ['', 'admin'],
            'spaces' => ['   ', 'admin'],
            'slash' => ['admin/foo', 'admin'],
            'underscore' => ['my_cms', 'admin'],
            'reserved_api' => ['api', 'admin'],
            'reserved_storage' => ['storage', 'admin'],
            'reserved_sanctum' => ['sanctum', 'admin'],
            'reserved_mcp' => ['mcp', 'admin'],
            'reserved_resolve' => ['resolve', 'admin'],
            'reserved_next' => ['_next', 'admin'],
            'reserved_articles' => ['articles', 'admin'],
            'reserved_forms' => ['forms', 'admin'],
            'reserved_member' => ['member', 'admin'],
            'too_long' => [str_repeat('a', 65), 'admin'],
        ];
    }
}
