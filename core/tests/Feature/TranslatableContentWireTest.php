<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Domain\Locale\Enums\PublicLocaleCookie;
use App\Models\Article;
use App\Models\Page;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

/** 記事・固定ページの translatable Wire 契約 */
final class TranslatableContentWireTest extends TestCase
{
    use RefreshDatabase;

    /** 公開多言語 OFF 時は string 入力で保存し、管理 API は string を返す */
    public function test_admin_article_accepts_string_when_public_i18n_disabled(): void
    {
        Sanctum::actingAs(User::factory()->admin()->create());

        $this->postJson('/api/admin/articles', [
            'title' => 'String Title',
            'slug' => 'string-title',
            'status' => 'published',
            'visibility' => 'public',
        ])->assertCreated()
            ->assertJsonPath('title', 'String Title');

        $article = Article::query()->where('slug', 'string-title')->firstOrFail();
        $this->assertSame(['ja' => 'String Title'], $article->title);
    }

    /** 公開多言語 OFF 時は非 ja の locale マップキーを拒否する */
    public function test_admin_article_rejects_non_ja_locale_map_when_disabled(): void
    {
        Sanctum::actingAs(User::factory()->admin()->create());

        $this->postJson('/api/admin/articles', [
            'title' => ['en' => 'Only English'],
            'slug' => 'en-only-title',
            'status' => 'published',
            'visibility' => 'public',
        ])->assertUnprocessable()
            ->assertJsonValidationErrors(['title']);
    }

    /** 公開多言語 ON 時は locale マップを保存し、公開 API は訪問者 locale で 1 値に解決する */
    public function test_public_resolve_returns_visitor_locale_string_when_enabled(): void
    {
        $this->enablePublicI18n([
            'public_locales' => 'ja,en',
            'public_primary_locale' => 'ja',
            'public_fallback_locale' => 'ja',
        ]);

        $page = Page::factory()->create([
            'slug' => 'locale-page',
            'page_type' => 'normal',
            'title' => ['ja' => '日本語タイトル', 'en' => 'English Title'],
        ]);

        $this->call(
            'GET',
            '/api/public/resolve/locale-page',
            [],
            [PublicLocaleCookie::Visitor->value => 'en'],
            [],
            ['HTTP_ACCEPT' => 'application/json'],
        )
            ->assertOk()
            ->assertJsonPath('data.title', 'English Title');

        $this->getJson('/api/public/resolve/locale-page')
            ->assertOk()
            ->assertJsonPath('data.title', '日本語タイトル');
    }

    /** 公開多言語 ON 時は管理 API が locale マップを返す */
    public function test_admin_page_returns_locale_map_when_enabled(): void
    {
        $this->enablePublicI18n([
            'public_locales' => 'ja,en',
            'public_primary_locale' => 'ja',
            'public_fallback_locale' => 'ja',
        ]);

        Sanctum::actingAs(User::factory()->admin()->create());

        $page = Page::factory()->create([
            'title' => ['ja' => '日本語', 'en' => 'English'],
        ]);

        $this->getJson('/api/admin/pages/'.$page->id)
            ->assertOk()
            ->assertJsonPath('title.ja', '日本語')
            ->assertJsonPath('title.en', 'English');
    }

    /** 公開多言語 ON 時も管理一覧の title は主言語 1 文字列（React 一覧表示用） */
    public function test_admin_pages_index_returns_primary_string_title_when_enabled(): void
    {
        $this->enablePublicI18n([
            'public_locales' => 'ja,en',
            'public_primary_locale' => 'ja',
            'public_fallback_locale' => 'ja',
        ]);

        Sanctum::actingAs(User::factory()->admin()->create());

        Page::factory()->create([
            'title' => ['ja' => '日本語一覧', 'en' => 'English List'],
        ]);

        $this->getJson('/api/admin/pages')
            ->assertOk()
            ->assertJsonPath('data.0.title', '日本語一覧');
    }

    /** 公開多言語 ON 時も管理記事一覧の title は主言語 1 文字列 */
    public function test_admin_articles_index_returns_primary_string_title_when_enabled(): void
    {
        $this->enablePublicI18n([
            'public_locales' => 'ja,en',
            'public_primary_locale' => 'ja',
            'public_fallback_locale' => 'ja',
        ]);

        Sanctum::actingAs(User::factory()->admin()->create());

        Article::factory()->create([
            'title' => ['ja' => '記事日本語', 'en' => 'Article English'],
        ]);

        $this->getJson('/api/admin/articles')
            ->assertOk()
            ->assertJsonPath('data.0.title', '記事日本語');
    }
}
