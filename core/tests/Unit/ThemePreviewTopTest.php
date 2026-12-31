<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Support\LocalDirectory;
use App\Support\ThemePreviewTop;
use PHPUnit\Framework\Attributes\Test;
use Tests\TestCase;

/** ThemePreviewTop の単体テスト */
final class ThemePreviewTopTest extends TestCase
{
    /** webp を最優先する */
    #[Test]
    public function test_resolve_prefers_webp_over_png(): void
    {
        $dir = sys_get_temp_dir().'/shocotte-preview-top-'.uniqid('', true);
        mkdir($dir);
        file_put_contents($dir.'/preview-top.png', 'png');
        file_put_contents($dir.'/preview-top.webp', 'webp');

        $path = ThemePreviewTop::resolveAbsolutePath($dir);
        $this->assertNotNull($path);
        $this->assertStringEndsWith('preview-top.webp', $path);

        LocalDirectory::removeRecursively($dir);
    }

    /** ファイルが無ければ null */
    #[Test]
    public function test_resolve_returns_null_when_missing(): void
    {
        $dir = sys_get_temp_dir().'/shocotte-preview-top-'.uniqid('', true);
        mkdir($dir);

        $this->assertNull(ThemePreviewTop::resolveAbsolutePath($dir));

        LocalDirectory::removeRecursively($dir);
    }

    /** MIME は拡張子に従う */
    #[Test]
    public function test_mime_type_for_path(): void
    {
        $this->assertSame('image/webp', ThemePreviewTop::mimeTypeForPath('/tmp/preview-top.webp'));
        $this->assertSame('image/png', ThemePreviewTop::mimeTypeForPath('/tmp/preview-top.png'));
        $this->assertSame('image/jpeg', ThemePreviewTop::mimeTypeForPath('/tmp/preview-top.jpg'));
    }

    /** 候補ファイル名のみ受理する */
    #[Test]
    public function test_is_candidate_file_name(): void
    {
        $this->assertTrue(ThemePreviewTop::isCandidateFileName('preview-top.png'));
        $this->assertFalse(ThemePreviewTop::isCandidateFileName('hero.png'));
        $this->assertFalse(ThemePreviewTop::isCandidateFileName('media/preview-top.png'));
    }
}
