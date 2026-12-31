<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Support\ThemeImportManifest;
use InvalidArgumentException;
use PHPUnit\Framework\Attributes\Test;
use Tests\TestCase;

/** theme.import.meta.json のパース */
final class ThemeImportManifestTest extends TestCase
{
    /** 合格 JSON をパースする */
    #[Test]
    public function test_parses_valid_manifest(): void
    {
        $manifest = ThemeImportManifest::parse(<<<'JSON'
{
  "slug": "corp",
  "name": "Corp Site",
  "description": "Corporate theme"
}
JSON);

        $this->assertSame('corp', $manifest->slug);
        $this->assertSame('Corp Site', $manifest->name);
        $this->assertSame('Corporate theme', $manifest->description);
        $this->assertFalse($manifest->coversMember);
        $this->assertFalse($manifest->coversEc);
        $this->assertSame([], $manifest->media);
    }

    /** coversMember / coversEc をパースする */
    #[Test]
    public function test_parses_coverage_booleans(): void
    {
        $manifest = ThemeImportManifest::parse(<<<'JSON'
{
  "slug": "corp",
  "name": "Corp Site",
  "description": "企業向けのテーマ",
  "coversMember": true,
  "coversEc": false
}
JSON);

        $this->assertTrue($manifest->coversMember);
        $this->assertFalse($manifest->coversEc);
    }

    /** media 配列をパースする */
    #[Test]
    public function test_parses_media_paths(): void
    {
        $manifest = ThemeImportManifest::parse(<<<'JSON'
{
  "slug": "corp",
  "name": "Corp Site",
  "media": ["media/hero.png"]
}
JSON);

        $this->assertSame(['media/hero.png'], $manifest->media);
    }

    /** 不正な media パスは拒否する */
    #[Test]
    public function test_rejects_invalid_media_path(): void
    {
        $this->expectException(InvalidArgumentException::class);
        $this->expectExceptionMessage('media');

        ThemeImportManifest::parse(<<<'JSON'
{
  "slug": "corp",
  "name": "Corp Site",
  "media": ["../x.png"]
}
JSON);
    }

    /** 許可外拡張子の media は拒否する */
    #[Test]
    public function test_rejects_disallowed_media_extension(): void
    {
        $this->expectException(InvalidArgumentException::class);
        $this->expectExceptionMessage('media');

        ThemeImportManifest::parse(<<<'JSON'
{
  "slug": "corp",
  "name": "Corp Site",
  "media": ["media/evil.js"]
}
JSON);
    }

    /** slug 欠如は拒否する */
    #[Test]
    public function test_rejects_missing_slug(): void
    {
        $this->expectException(InvalidArgumentException::class);
        $this->expectExceptionMessage('slug');

        ThemeImportManifest::parse('{"name":"Corp"}');
    }
}
