<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Support\ThemeImportMediaPath;
use Illuminate\Http\UploadedFile;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\TestCase;

/** テーマ取込 media パス・MIME */
final class ThemeImportMediaPathTest extends TestCase
{
    /**
     * 相対パスの可否
     *
     * @param  string  $path     候補
     * @param  boolean $expected 期待
     */
    #[DataProvider('relativePathProvider')]
    public function test_is_valid_relative_path(string $path, bool $expected): void
    {
        $this->assertSame($expected, ThemeImportMediaPath::isValidRelativePath($path));
    }

    /**
     * @return array<string, array{string, bool}>
     */
    public static function relativePathProvider(): array
    {
        return [
            'png' => ['media/hero.png', true],
            'woff2' => ['media/brand.woff2', true],
            'js' => ['media/evil.js', false],
            'html' => ['media/x.html', false],
            'nested' => ['media/sub/x.png', false],
            'dotdot' => ['media/../x.png', false],
        ];
    }

    /** 実 PNG は MIME OK */
    public function test_validate_uploaded_file_accepts_png_image(): void
    {
        $file = UploadedFile::fake()->image('hero.png');

        $this->assertSame(
            [],
            ThemeImportMediaPath::validateUploadedFile($file, 'media/hero.png'),
        );
    }

    /** 中身が画像でない png 名は拒否 */
    public function test_validate_uploaded_file_rejects_non_image_bytes(): void
    {
        $file = UploadedFile::fake()->createWithContent('hero.png', 'not-an-image');
        $errors = ThemeImportMediaPath::validateUploadedFile($file, 'media/hero.png');

        $this->assertNotSame([], $errors);
        $this->assertStringContainsString('MIME', $errors[0] ?? '');
    }

    /** 安全な SVG は受理する */
    public function test_validate_uploaded_file_accepts_safe_svg(): void
    {
        $svg = '<svg xmlns="http://www.w3.org/2000/svg"><circle r="1"/></svg>';
        $file = UploadedFile::fake()->createWithContent('icon.svg', $svg);

        $this->assertSame(
            [],
            ThemeImportMediaPath::validateUploadedFile($file, 'media/icon.svg'),
        );
    }

    /** script 入り SVG は拒否する */
    public function test_validate_uploaded_file_rejects_svg_with_script(): void
    {
        $svg = '<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>';
        $file = UploadedFile::fake()->createWithContent('evil.svg', $svg);
        $errors = ThemeImportMediaPath::validateUploadedFile($file, 'media/evil.svg');

        $this->assertNotSame([], $errors);
        $this->assertStringContainsString('script', $errors[0] ?? '');
    }

    /** svgContainsScript の判定 */
    public function test_svg_contains_script_detects_handlers(): void
    {
        $this->assertTrue(
            ThemeImportMediaPath::svgContainsScript(
                '<svg onclick="evil()"><rect/></svg>',
            ),
        );
        $this->assertFalse(
            ThemeImportMediaPath::svgContainsScript(
                '<svg xmlns="http://www.w3.org/2000/svg"><rect/></svg>',
            ),
        );
    }
}
