<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Domain\Locale\Enums\PublicLocaleCookie;
use App\Enums\Visibility;
use App\Models\Article;
use App\Models\Category;
use App\Models\Tag;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Testing\TestResponse;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

/**
 * カテゴリ・タグ name の translatable 契約
 */
final class TaxonomyTranslatableApiTest extends TestCase
{
    use RefreshDatabase;

    /**
     * 訪問者 Cookie 付き GET
     *
     * @param string $uri    リクエスト URI
     * @param string $locale Cookie locale
     */
    private function getJsonWithVisitorLocale(string $uri, string $locale): TestResponse
    {
        return $this->call(
            'GET',
            $uri,
            [],
            [PublicLocaleCookie::Visitor->value => $locale],
            [],
            ['HTTP_ACCEPT' => 'application/json'],
        );
    }

    /** 公開多言語 OFF 時は string 入力で保存し、管理 API は string を返す */
    public function test_admin_taxonomy_accepts_string_name_when_public_i18n_disabled(): void
    {
        Sanctum::actingAs(User::factory()->admin()->create());

        $this->postJson('/api/admin/taxonomy/categories', ['name' => 'News'])
            ->assertCreated()
            ->assertJsonPath('name', 'News');

        $category = Category::query()->where('slug', 'news')->firstOrFail();
        $this->assertSame(['ja' => 'News'], $category->name);
    }

    /** 公開多言語 OFF 時は非 ja の locale マップキーを拒否する */
    public function test_admin_taxonomy_rejects_non_ja_locale_map_when_disabled(): void
    {
        Sanctum::actingAs(User::factory()->admin()->create());

        $this->postJson('/api/admin/taxonomy/tags', [
            'name' => ['en' => 'Only English'],
        ])->assertUnprocessable()
            ->assertJsonValidationErrors(['name']);
    }

    /** 公開多言語 ON 時は locale マップを保存し、管理 taxonomy API はマップを返す */
    public function test_admin_taxonomy_returns_name_locale_map_when_enabled(): void
    {
        $this->enablePublicI18n();
        Sanctum::actingAs(User::factory()->admin()->create());

        $this->postJson('/api/admin/taxonomy/categories', [
            'name' => ['ja' => 'ニュース', 'en' => 'News'],
            'slug' => 'news-i18n',
        ])->assertCreated()
            ->assertJsonPath('name.ja', 'ニュース')
            ->assertJsonPath('name.en', 'News');

        $category = Category::query()->where('slug', 'news-i18n')->firstOrFail();
        $this->assertSame(['ja' => 'ニュース', 'en' => 'News'], $category->name);
    }

    /** 公開記事 API は訪問者 locale で categoryLabel / tagLabel を 1 値に解決する */
    public function test_public_article_resolves_taxonomy_labels_by_visitor_locale(): void
    {
        $this->enablePublicI18n();
        $category = Category::factory()->create([
            'name' => ['ja' => '日本語カテゴリ', 'en' => 'English Category'],
            'slug' => 'i18n-category',
        ]);
        $tag = Tag::factory()->create([
            'name' => ['ja' => '日本語タグ', 'en' => 'English Tag'],
            'slug' => 'i18n-tag',
        ]);
        $article = Article::factory()->create(['visibility' => Visibility::Public->value]);
        $article->categories()->sync([$category->id]);
        $article->tags()->sync([$tag->id]);

        $this->getJsonWithVisitorLocale('/api/articles', 'en')
            ->assertOk()
            ->assertJsonPath('data.0.categoryLabel', 'English Category')
            ->assertJsonPath('data.0.tagLabel', 'English Tag');

        $this->getJson('/api/articles')
            ->assertOk()
            ->assertJsonPath('data.0.categoryLabel', '日本語カテゴリ')
            ->assertJsonPath('data.0.tagLabel', '日本語タグ');
    }

    /** en 未入力時は f2 フォールバックで ja 名称を categoryLabel に返す */
    public function test_public_category_label_falls_back_when_visitor_locale_missing(): void
    {
        $this->enablePublicI18n();
        $category = Category::factory()->create([
            'name' => ['ja' => '日本語のみ'],
            'slug' => 'ja-only-category',
        ]);
        $article = Article::factory()->create(['visibility' => Visibility::Public->value]);
        $article->categories()->sync([$category->id]);

        $this->getJsonWithVisitorLocale('/api/articles', 'en')
            ->assertOk()
            ->assertJsonPath('data.0.categoryLabel', '日本語のみ');
    }

    /** 複数カテゴリは解決後名称の natural sort 先頭を categoryLabel に返す */
    public function test_public_category_label_sorts_by_resolved_name(): void
    {
        $this->enablePublicI18n();
        $zebra = Category::factory()->create([
            'name' => ['ja' => 'Zebra', 'en' => 'Zebra'],
            'slug' => 'zebra-cat',
        ]);
        $alpha = Category::factory()->create([
            'name' => ['ja' => 'Alpha', 'en' => 'Alpha'],
            'slug' => 'alpha-cat',
        ]);
        $article = Article::factory()->create(['visibility' => Visibility::Public->value]);
        $article->categories()->sync([$zebra->id, $alpha->id]);

        $this->getJsonWithVisitorLocale('/api/articles', 'en')
            ->assertOk()
            ->assertJsonPath('data.0.categoryLabel', 'Alpha');
    }

    /** 管理記事の categoryLabels / tagLabels は Admin locale で解決する（既定 ja） */
    public function test_admin_article_returns_taxonomy_labels_for_admin_locale_ja(): void
    {
        $this->enablePublicI18n();
        Sanctum::actingAs(User::factory()->admin()->create(['admin_locale' => 'ja']));

        $category = Category::factory()->create([
            'name' => ['ja' => '日本語カテゴリ', 'en' => 'English Category'],
        ]);
        $tag = Tag::factory()->create([
            'name' => ['ja' => '日本語タグ', 'en' => 'English Tag'],
        ]);
        $article = Article::factory()->create();
        $article->categories()->sync([$category->id]);
        $article->tags()->sync([$tag->id]);

        $this->getJson('/api/admin/articles/'.$article->id)
            ->assertOk()
            ->assertJsonPath('categoryLabels.0', '日本語カテゴリ')
            ->assertJsonPath('tagLabels.0', '日本語タグ');
    }

    /** 管理 UI が en のとき categoryLabels / tagLabels は en 名称を返す */
    public function test_admin_article_returns_taxonomy_labels_for_admin_locale_en(): void
    {
        $this->enablePublicI18n();
        Sanctum::actingAs(User::factory()->admin()->create(['admin_locale' => 'en']));

        $category = Category::factory()->create([
            'name' => ['ja' => '日本語カテゴリ', 'en' => 'English Category'],
        ]);
        $tag = Tag::factory()->create([
            'name' => ['ja' => '日本語タグ', 'en' => 'English Tag'],
        ]);
        $article = Article::factory()->create();
        $article->categories()->sync([$category->id]);
        $article->tags()->sync([$tag->id]);

        $this->getJson('/api/admin/articles/'.$article->id)
            ->assertOk()
            ->assertJsonPath('categoryLabels.0', 'English Category')
            ->assertJsonPath('tagLabels.0', 'English Tag');

        $this->getJson('/api/admin/articles')
            ->assertOk()
            ->assertJsonPath('data.0.categoryLabels.0', 'English Category')
            ->assertJsonPath('data.0.tagLabels.0', 'English Tag');
    }

    /** Admin locale en でも当該 locale 未入力なら公開フォールバック（ja）へ落ちる */
    public function test_admin_article_taxonomy_labels_fall_back_when_admin_locale_missing(): void
    {
        $this->enablePublicI18n();
        Sanctum::actingAs(User::factory()->admin()->create(['admin_locale' => 'en']));

        $category = Category::factory()->create([
            'name' => ['ja' => '日本語のみカテゴリ', 'en' => ''],
        ]);
        $article = Article::factory()->create();
        $article->categories()->sync([$category->id]);

        $this->getJson('/api/admin/articles/'.$article->id)
            ->assertOk()
            ->assertJsonPath('categoryLabels.0', '日本語のみカテゴリ');
    }

    /** 公開多言語 OFF 時は訪問者 Cookie を無視し主言語の categoryLabel を返す */
    public function test_public_category_label_ignores_visitor_cookie_when_i18n_disabled(): void
    {
        $category = Category::factory()->create([
            'name' => ['ja' => '日本語カテゴリ', 'en' => 'English Category'],
            'slug' => 'cookie-ignore-cat',
        ]);
        $article = Article::factory()->create(['visibility' => Visibility::Public->value]);
        $article->categories()->sync([$category->id]);

        $this->getJsonWithVisitorLocale('/api/articles', 'en')
            ->assertOk()
            ->assertJsonPath('data.0.categoryLabel', '日本語カテゴリ');
    }

    /** en 名称があるとき訪問者 en で ja 名称を categoryLabel に返さない */
    public function test_public_category_label_does_not_use_ja_when_en_filled(): void
    {
        $this->enablePublicI18n();
        $category = Category::factory()->create([
            'name' => ['ja' => '日本語のみ出ない', 'en' => 'English Only Badge'],
            'slug' => 'en-badge-cat',
        ]);
        $article = Article::factory()->create(['visibility' => Visibility::Public->value]);
        $article->categories()->sync([$category->id]);

        $this->getJsonWithVisitorLocale('/api/articles', 'en')
            ->assertOk()
            ->assertJsonPath('data.0.categoryLabel', 'English Only Badge');
    }

    /** 複数カテゴリは訪問者 locale の解決後名称で sort する（ja 順と異なる） */
    public function test_public_category_label_sorts_by_visitor_locale_not_primary(): void
    {
        $this->enablePublicI18n();
        $earlyJa = Category::factory()->create([
            'name' => ['ja' => 'アーリー', 'en' => 'Zebra'],
            'slug' => 'early-ja-cat',
        ]);
        $lateJa = Category::factory()->create([
            'name' => ['ja' => 'ゼブラ', 'en' => 'Alpha'],
            'slug' => 'late-ja-cat',
        ]);
        $article = Article::factory()->create(['visibility' => Visibility::Public->value]);
        $article->categories()->sync([$earlyJa->id, $lateJa->id]);

        $this->getJsonWithVisitorLocale('/api/articles', 'en')
            ->assertOk()
            ->assertJsonPath('data.0.categoryLabel', 'Alpha');
    }
}
