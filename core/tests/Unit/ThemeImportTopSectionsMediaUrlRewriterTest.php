<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Domain\ThemeImport\Services\ThemeImportTopSectionsMediaUrlRewriter;
use JsonException;
use PHPUnit\Framework\Attributes\Test;
use Tests\TestCase;

/**
 * TOP sections のテーマ media URL → Media URL 書き換え
 */
final class ThemeImportTopSectionsMediaUrlRewriterTest extends TestCase
{
    /**
     * /themes/{slug}/media/... を /storage/... へ直す
     *
     * @throws JsonException JSON encode/decode failed.
     */
    #[Test]
    public function test_rewrites_theme_public_media_urls(): void
    {
        $json = json_encode(
            ['bodyHtml' => ['ja' => '<img src="/themes/folio/media/hero.png" alt="">']],
            JSON_THROW_ON_ERROR,
        );
        $out = (new ThemeImportTopSectionsMediaUrlRewriter)->rewrite(
            $json,
            'folio',
            ['media/hero.png' => '/storage/media/abc.png'],
        );

        $decoded = json_decode($out, true, 512, JSON_THROW_ON_ERROR);
        $this->assertSame(
            '<img src="/storage/media/abc.png" alt="">',
            $decoded['bodyHtml']['ja'],
        );
        $this->assertStringNotContainsString('/themes/folio/media/', $out);
    }

    /** 相対 media/... も直す */
    #[Test]
    public function test_rewrites_relative_media_paths(): void
    {
        $json = '<img src="media/hero.png" alt="">';
        $out = (new ThemeImportTopSectionsMediaUrlRewriter)->rewrite(
            $json,
            'folio',
            ['media/hero.png' => '/storage/media/abc.png'],
        );

        $this->assertSame('<img src="/storage/media/abc.png" alt="">', $out);
    }

    /** 対応表が空ならそのまま */
    #[Test]
    public function test_leaves_json_when_map_empty(): void
    {
        $json = '{"x":"/themes/folio/media/hero.png"}';
        $out = (new ThemeImportTopSectionsMediaUrlRewriter)->rewrite($json, 'folio', []);

        $this->assertSame($json, $out);
    }
}
