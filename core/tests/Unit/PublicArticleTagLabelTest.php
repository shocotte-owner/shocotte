<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Models\Article;
use App\Models\Tag;
use App\Support\PublicArticleTagLabel;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/** {@see PublicArticleTagLabel} */
final class PublicArticleTagLabelTest extends TestCase
{
    use RefreshDatabase;

    /** タグ未設定の記事は空文字を返す */
    public function test_primary_returns_empty_when_no_tags(): void
    {
        $article = Article::factory()->create();
        $article->load('tags');

        self::assertSame('', PublicArticleTagLabel::primary($article, 'ja'));
    }

    /** 複数タグのとき解決後名称の natural sort 先頭を返す */
    public function test_primary_returns_first_tag_name_sorted_by_resolved_name(): void
    {
        $article = Article::factory()->create();
        $zebra = Tag::factory()->create(['name' => 'Zebra']);
        $alpha = Tag::factory()->create(['name' => 'Alpha']);
        $article->tags()->sync([$zebra->id, $alpha->id]);
        $article->load('tags');

        self::assertSame('Alpha', PublicArticleTagLabel::primary($article, 'ja'));
    }

    /** 訪問者 locale で名称を解決する */
    public function test_primary_resolves_visitor_locale(): void
    {
        $this->enablePublicI18n();
        $article = Article::factory()->create();
        $tag = Tag::factory()->create([
            'name' => ['ja' => '日本語', 'en' => 'English'],
        ]);
        $article->tags()->sync([$tag->id]);
        $article->load('tags');

        self::assertSame('English', PublicArticleTagLabel::primary($article, 'en'));
        self::assertSame('日本語', PublicArticleTagLabel::primary($article, 'ja'));
    }

    /** tags 未 load のときは空文字を返す */
    public function test_primary_returns_empty_when_tags_not_loaded(): void
    {
        $article = Article::factory()->create();
        $tag = Tag::factory()->create();
        $article->tags()->sync([$tag->id]);

        self::assertSame('', PublicArticleTagLabel::primary($article, 'ja'));
    }
}
