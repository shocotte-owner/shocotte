<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Support\ThemeImportPartUploadRules;
use Illuminate\Http\UploadedFile;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\TestCase;

/**
 * テーマ取込 multipart の部品名・パス検証
 */
final class ThemeImportPartUploadRulesTest extends TestCase
{
    /**
     * getClientOriginalPath 経由で media/ 付きを読む
     */
    public function test_client_upload_path_keeps_media_prefix(): void
    {
        $file = UploadedFile::fake()->image('media/hero.png');

        $this->assertSame('hero.png', $file->getClientOriginalName());
        $this->assertSame(
            'media/hero.png',
            ThemeImportPartUploadRules::clientUploadPath($file),
        );
    }

    /**
     * 正規化後の相対パス
     *
     * @param  string $input    生のアップロード名
     * @param  string $expected 期待する相対パス
     */
    #[DataProvider('normalizeUploadNameProvider')]
    public function test_normalize_upload_name(string $input, string $expected): void
    {
        $this->assertSame(
            $expected,
            ThemeImportPartUploadRules::normalizeUploadName($input),
        );
    }

    /**
     * @return array<string, array{string, string}>
     */
    public static function normalizeUploadNameProvider(): array
    {
        return [
            'media relative' => ['media/hero.png', 'media/hero.png'],
            'media with folder prefix' => ['pack/media/hero.png', 'media/hero.png'],
            'html basename' => ['layout.shell.html', 'layout.shell.html'],
            'backslash media' => ['media\\hero.png', 'media/hero.png'],
            'dotdot rejected to basename' => ['../media/hero.png', 'hero.png'],
            'js media rejected to basename' => ['media/evil.js', 'evil.js'],
            'nested theme path rejected' => ['folio/extra/media/hero.png', 'hero.png'],
            'media subfolder rejected' => ['folio/media/sub/hero.png', 'hero.png'],
        ];
    }

    /**
     * manifest.media に合う media 部品を受理する
     */
    public function test_validate_multipart_parts_accepts_declared_media(): void
    {
        $parts = [
            UploadedFile::fake()->createWithContent(
                'theme.import.meta.json',
                '{"slug":"x","name":"X","media":["media/hero.png"]}',
            ),
            UploadedFile::fake()->createWithContent(
                'layout.shell.html',
                '<html lang=""></html>',
            ),
            UploadedFile::fake()->image('media/hero.png'),
        ];

        $this->assertSame(
            [],
            ThemeImportPartUploadRules::validateMultipartParts($parts),
        );
    }

    /** TOP キャプチャ（preview-top.png）を受理する */
    public function test_validate_multipart_parts_accepts_preview_top(): void
    {
        $parts = [
            UploadedFile::fake()->createWithContent(
                'theme.import.meta.json',
                '{"slug":"x","name":"X","media":[]}',
            ),
            UploadedFile::fake()->createWithContent(
                'layout.shell.html',
                '<html lang=""></html>',
            ),
            UploadedFile::fake()->image('preview-top.png'),
        ];

        $this->assertSame(
            [],
            ThemeImportPartUploadRules::validateMultipartParts($parts),
        );
    }

    /** 追加 CSS（tokens.append.css）を受理する */
    public function test_validate_multipart_parts_accepts_tokens_append(): void
    {
        $parts = [
            UploadedFile::fake()->createWithContent(
                'theme.import.meta.json',
                '{"slug":"x","name":"X","media":[]}',
            ),
            UploadedFile::fake()->createWithContent(
                'layout.shell.html',
                '<html lang=""></html>',
            ),
            UploadedFile::fake()->createWithContent(
                'tokens.append.css',
                '.theme-default .prose-theme h3 { font-size: 1rem; }',
            ),
        ];

        $this->assertSame(
            [],
            ThemeImportPartUploadRules::validateMultipartParts($parts),
        );
    }

    /**
     * 拡張子が許可外の media は拒否する
     */
    public function test_validate_multipart_parts_rejects_disallowed_media_extension(): void
    {
        $parts = [
            UploadedFile::fake()->createWithContent(
                'theme.import.meta.json',
                '{"slug":"x","name":"X","media":[]}',
            ),
            UploadedFile::fake()->createWithContent(
                'layout.shell.html',
                '<html lang=""></html>',
            ),
            UploadedFile::fake()->createWithContent('media/evil.js', 'alert(1)'),
        ];

        $errors = ThemeImportPartUploadRules::validateMultipartParts($parts);
        $this->assertArrayHasKey('parts.2', $errors);
    }

    /**
     * 実体 MIME が拡張子と合わない media は拒否する
     */
    public function test_validate_multipart_parts_rejects_mismatched_media_mime(): void
    {
        $parts = [
            UploadedFile::fake()->createWithContent(
                'theme.import.meta.json',
                '{"slug":"x","name":"X","media":["media/hero.png"]}',
            ),
            UploadedFile::fake()->createWithContent(
                'layout.shell.html',
                '<html lang=""></html>',
            ),
            UploadedFile::fake()->createWithContent('media/hero.png', 'not-an-image'),
        ];

        $errors = ThemeImportPartUploadRules::validateMultipartParts($parts);
        $this->assertArrayHasKey('parts.2', $errors);
        $this->assertStringContainsString('MIME', $errors['parts.2'][0] ?? '');
    }

    /**
     * basename のみのアップロードでも partsPaths で media/ を復元する
     */
    public function test_resolve_upload_name_prefers_declared_parts_path(): void
    {
        $file = UploadedFile::fake()->image('hero.png');

        $this->assertSame(
            'media/hero.png',
            ThemeImportPartUploadRules::resolveUploadName($file, 'media/hero.png'),
        );
    }
}
