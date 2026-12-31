<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Domain\Page\Enums\ArticlesParentPage;
use App\Models\Page;
use Database\Seeders\Demo\ArticlesParentPageSeed;
use Database\Seeders\Demo\DefaultThemeDemoSeeder;
use Database\Seeders\Demo\JournalThemeDemoSeeder;
use Database\Seeders\Demo\ThemeDemoSupport;
use Database\Seeders\DemoContentSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/**
 * 親記事一覧 Page の demo／初期化投入
 */
final class ArticlesParentPageSeedTest extends TestCase
{
    use RefreshDatabase;

    /** DemoContentSeeder が親一覧を 1 件投入する */
    public function test_demo_content_seeder_creates_articles_parent(): void
    {
        $this->seed(DemoContentSeeder::class);

        $parent = Page::query()->where('slug', ArticlesParentPage::Slug)->first();
        self::assertNotNull($parent);
        self::assertSame(ArticlesParentPage::PageType, $parent->page_type);
        self::assertSame('記事一覧', $parent->title['ja'] ?? $parent->title);
        self::assertSame('Articles', $parent->title['en'] ?? '');
        self::assertSame('記事', $parent->eyebrow['ja'] ?? '');
        self::assertSame('Stories', $parent->eyebrow['en'] ?? '');
        self::assertNull($parent->filter_category_id);
        self::assertNull($parent->filter_tag_id);
        self::assertDatabaseHas('pages', ['slug' => 'news', 'page_type' => 'articles']);
    }

    /** 再実行しても親は 1 件のまま */
    public function test_ensure_is_idempotent(): void
    {
        ArticlesParentPageSeed::ensure();
        ArticlesParentPageSeed::ensure();

        self::assertSame(
            1,
            Page::query()->where('slug', ArticlesParentPage::Slug)->count(),
        );
    }

    /** テーマ切替・purge 後も親は残り、ハブと共存する */
    public function test_theme_purge_keeps_parent_and_hubs_coexist(): void
    {
        $this->seed(DemoContentSeeder::class);
        $this->seed(JournalThemeDemoSeeder::class);

        self::assertDatabaseHas('pages', [
            'slug' => ArticlesParentPage::Slug,
            'page_type' => ArticlesParentPage::PageType,
        ]);
        self::assertDatabaseHas('pages', ['slug' => 'essay', 'page_type' => 'articles']);

        ThemeDemoSupport::purgeAllPackages();

        self::assertDatabaseHas('pages', ['slug' => ArticlesParentPage::Slug]);
        self::assertDatabaseMissing('pages', ['slug' => 'essay']);

        $this->seed(DefaultThemeDemoSeeder::class);

        self::assertSame(
            1,
            Page::query()->where('slug', ArticlesParentPage::Slug)->count(),
        );
        self::assertDatabaseHas('pages', ['slug' => 'news', 'page_type' => 'articles']);
    }
}
