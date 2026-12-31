<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Models\Article;
use App\Models\Category;
use App\Support\PublicArticleCategoryLabel;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/** {@see PublicArticleCategoryLabel} */
final class PublicArticleCategoryLabelTest extends TestCase
{
    use RefreshDatabase;

    /** カテゴリ未設定の記事は空文字を返す */
    public function test_primary_returns_empty_when_no_categories(): void
    {
        $article = Article::factory()->create();
        $article->load('categories');

        self::assertSame('', PublicArticleCategoryLabel::primary($article, 'ja'));
    }

    /** 複数カテゴリのとき解決後名称の natural sort 先頭を返す */
    public function test_primary_returns_first_category_name_sorted_by_resolved_name(): void
    {
        $article = Article::factory()->create();
        $zebra = Category::factory()->create(['name' => 'Zebra']);
        $alpha = Category::factory()->create(['name' => 'Alpha']);
        $article->categories()->sync([$zebra->id, $alpha->id]);
        $article->load('categories');

        self::assertSame('Alpha', PublicArticleCategoryLabel::primary($article, 'ja'));
    }

    /** 訪問者 locale で名称を解決する */
    public function test_primary_resolves_visitor_locale(): void
    {
        $this->enablePublicI18n();
        $article = Article::factory()->create();
        $category = Category::factory()->create([
            'name' => ['ja' => '日本語', 'en' => 'English'],
        ]);
        $article->categories()->sync([$category->id]);
        $article->load('categories');

        self::assertSame('English', PublicArticleCategoryLabel::primary($article, 'en'));
        self::assertSame('日本語', PublicArticleCategoryLabel::primary($article, 'ja'));
    }

    /** categories 未 load のときは空文字を返す */
    public function test_primary_returns_empty_when_categories_not_loaded(): void
    {
        $article = Article::factory()->create();
        $category = Category::factory()->create();
        $article->categories()->sync([$category->id]);

        self::assertSame('', PublicArticleCategoryLabel::primary($article, 'ja'));
    }
}
