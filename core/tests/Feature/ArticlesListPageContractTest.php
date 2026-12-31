<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Enums\ContentStatus;
use App\Enums\Visibility;
use App\Models\Article;
use App\Models\Category;
use App\Models\Page;
use App\Models\User;
use App\Support\ContentOptimisticLock;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

/**
 * 親記事一覧 Page の削除拒否・slug／filter 契約・公開 resolve
 */
final class ArticlesListPageContractTest extends TestCase
{
    use RefreshDatabase;

    /** 親一覧は削除できず 403・行が残る */
    public function test_destroy_rejects_articles_parent_page(): void
    {
        $parent = $this->createArticlesParent();
        Sanctum::actingAs(User::factory()->admin()->create());

        $this->deleteJson('/api/admin/pages/'.$parent->id)
            ->assertForbidden();

        $this->assertDatabaseHas('pages', ['id' => $parent->id, 'slug' => 'articles']);
    }

    /** 追加ハブは削除できる */
    public function test_destroy_allows_articles_hub(): void
    {
        $hub = Page::factory()->create([
            'slug' => 'news-hub',
            'page_type' => 'articles',
        ]);
        Sanctum::actingAs(User::factory()->admin()->create());

        $this->deleteJson('/api/admin/pages/'.$hub->id)->assertNoContent();
        $this->assertDatabaseMissing('pages', ['id' => $hub->id]);
    }

    /** 親の slug 変更は 422 */
    public function test_update_rejects_changing_articles_parent_slug(): void
    {
        $parent = $this->createArticlesParent();
        Sanctum::actingAs(User::factory()->admin()->create());

        $this->putJson('/api/admin/pages/'.$parent->id, [
            ...$this->pagePayload(
                slug: 'not-articles',
                pageType: 'articles',
            ),
            'updatedAt' => ContentOptimisticLock::toWire($parent->updated_at),
        ])->assertUnprocessable()
            ->assertJsonValidationErrors(['slug']);
    }

    /** 親への filter は 422 */
    public function test_store_rejects_articles_parent_with_category_filter(): void
    {
        $category = Category::factory()->create();
        Sanctum::actingAs(User::factory()->admin()->create());

        $this->postJson('/api/admin/pages', [
            ...$this->pagePayload(slug: 'articles', pageType: 'articles'),
            'filterCategoryId' => $category->id,
        ])->assertUnprocessable()
            ->assertJsonValidationErrors(['filterCategoryId']);
    }

    /** 予約 slug のハブ作成は 422 */
    public function test_store_rejects_hub_with_reserved_slug(): void
    {
        Sanctum::actingAs(User::factory()->admin()->create());

        $this->postJson('/api/admin/pages', $this->pagePayload(
            slug: 'admin',
            pageType: 'articles',
        ))->assertUnprocessable()
            ->assertJsonValidationErrors(['slug']);
    }

    /** 言語コード slug のハブ作成は 422 */
    public function test_store_rejects_hub_with_locale_code_slug(): void
    {
        Sanctum::actingAs(User::factory()->admin()->create());

        $this->postJson('/api/admin/pages', $this->pagePayload(
            slug: 'en',
            pageType: 'articles',
        ))->assertUnprocessable()
            ->assertJsonValidationErrors(['slug']);
    }

    /** 2 件目の親 slug は unique で 422 */
    public function test_store_rejects_second_articles_parent_slug(): void
    {
        $this->createArticlesParent();
        Sanctum::actingAs(User::factory()->admin()->create());

        $this->postJson('/api/admin/pages', $this->pagePayload(
            slug: 'articles',
            pageType: 'articles',
        ))->assertUnprocessable()
            ->assertJsonValidationErrors(['slug']);
    }

    /** 公開済み親は resolve/articles で articles_hub になる */
    public function test_resolve_returns_published_articles_parent(): void
    {
        $this->createArticlesParent([
            'title' => ['ja' => '記事一覧'],
            'body' => ['ja' => '<p>すべて</p>'],
            'status' => ContentStatus::Published->value,
            'visibility' => Visibility::Public->value,
            'published_at' => now(),
        ]);
        Article::factory()->create(['visibility' => Visibility::Public->value]);

        $this->getJson('/api/public/resolve/articles')
            ->assertOk()
            ->assertJsonPath('kind', 'articles_hub')
            ->assertJsonPath('data.slug', 'articles')
            ->assertJsonPath('data.title', '記事一覧')
            ->assertJsonCount(1, 'data.articles.data');
    }

    /** 下書きの親は resolve で 404 */
    public function test_resolve_hides_draft_articles_parent(): void
    {
        $this->createArticlesParent([
            'status' => ContentStatus::Draft->value,
            'published_at' => null,
        ]);

        $this->getJson('/api/public/resolve/articles')->assertNotFound();
    }

    /**
     * @param  array<string, mixed> $overrides 上書き
     */
    private function createArticlesParent(array $overrides = []): Page
    {
        return Page::factory()->create(array_merge([
            'slug' => 'articles',
            'page_type' => 'articles',
            'filter_category_id' => null,
            'filter_tag_id' => null,
            'status' => ContentStatus::Published->value,
            'visibility' => Visibility::Public->value,
            'published_at' => now(),
        ], $overrides));
    }

    /**
     * @param  string $slug     ページ slug
     * @param  string $pageType ページ種別
     * @return array<string, mixed>
     */
    private function pagePayload(string $slug, string $pageType): array
    {
        $payload = [
            'title' => 'List',
            'slug' => $slug,
            'pageType' => $pageType,
            'status' => ContentStatus::Published->value,
            'visibility' => Visibility::Public->value,
            'publishedAt' => now()->toIso8601String(),
        ];

        if ($pageType === 'articles') {
            $payload['articlesPerPage'] = 20;
        }

        return $payload;
    }

    /** articlesPerPage が公開 resolve の件数に効く */
    public function test_resolve_respects_articles_per_page(): void
    {
        $this->createArticlesParent([
            'articles_per_page' => 5,
        ]);
        Article::factory()->count(8)->create(['visibility' => Visibility::Public->value]);

        $this->getJson('/api/public/resolve/articles')
            ->assertOk()
            ->assertJsonCount(5, 'data.articles.data')
            ->assertJsonPath('data.articles.perPage', 5);
    }

    /** 範囲外の articlesPerPage は 422 */
    public function test_store_rejects_invalid_articles_per_page(): void
    {
        Sanctum::actingAs(User::factory()->admin()->create());

        $this->postJson('/api/admin/pages', [
            ...$this->pagePayload(slug: 'news-hub', pageType: 'articles'),
            'articlesPerPage' => 0,
        ])->assertUnprocessable()
            ->assertJsonValidationErrors(['articlesPerPage']);
    }

    /** articlesPerPage を保存できる */
    public function test_store_persists_articles_per_page(): void
    {
        Sanctum::actingAs(User::factory()->admin()->create());

        $response = $this->postJson('/api/admin/pages', [
            ...$this->pagePayload(slug: 'news-hub', pageType: 'articles'),
            'articlesPerPage' => 7,
        ])->assertCreated();

        $response->assertJsonPath('articlesPerPage', 7);
        $this->assertDatabaseHas('pages', [
            'slug' => 'news-hub',
            'articles_per_page' => 7,
        ]);
    }
}
