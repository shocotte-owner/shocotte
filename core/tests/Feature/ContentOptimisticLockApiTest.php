<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Enums\ContentStatus;
use App\Enums\Visibility;
use App\Models\Article;
use App\Models\Page;
use App\Models\User;
use App\Support\ContentOptimisticLock;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

/**
 * 記事・固定ページ更新の updatedAt 楽観ロック HTTP 契約
 */
class ContentOptimisticLockApiTest extends TestCase
{
    use RefreshDatabase;

    /** 一致する updatedAt なら記事更新できる */
    public function test_article_update_accepts_matching_updated_at(): void
    {
        Sanctum::actingAs(User::factory()->admin()->create());
        $article = Article::factory()->create(['title' => ['ja' => 'Before']]);
        $updatedAt = ContentOptimisticLock::toWire($article->updated_at);
        $this->assertNotNull($updatedAt);

        $this->putJson('/api/admin/articles/'.$article->id, [
            'title' => 'After',
            'slug' => $article->slug,
            'body' => '<p>x</p>',
            'status' => ContentStatus::Draft->value,
            'visibility' => Visibility::Public->value,
            'updatedAt' => $updatedAt,
            'categoryIds' => [],
            'tagIds' => [],
        ])->assertOk()
            ->assertJsonPath('title', 'After')
            ->assertJsonStructure(['updatedAt']);
    }

    /** 不一致の updatedAt は 409 */
    public function test_article_update_rejects_stale_updated_at(): void
    {
        Sanctum::actingAs(User::factory()->admin()->create());
        $article = Article::factory()->create();

        $this->putJson('/api/admin/articles/'.$article->id, [
            'title' => 'After',
            'slug' => $article->slug,
            'body' => '<p>x</p>',
            'status' => ContentStatus::Draft->value,
            'visibility' => Visibility::Public->value,
            'updatedAt' => '2000-01-01T00:00:00+00:00',
            'categoryIds' => [],
            'tagIds' => [],
        ])->assertStatus(409)
            ->assertJsonPath('message', __('admin.errors.content_update_conflict'));
    }

    /** 更新で updatedAt 欠落は 422 */
    public function test_article_update_requires_updated_at(): void
    {
        Sanctum::actingAs(User::factory()->admin()->create());
        $article = Article::factory()->create();

        $this->putJson('/api/admin/articles/'.$article->id, [
            'title' => 'After',
            'slug' => $article->slug,
            'body' => '<p>x</p>',
            'status' => ContentStatus::Draft->value,
            'visibility' => Visibility::Public->value,
            'categoryIds' => [],
            'tagIds' => [],
        ])->assertUnprocessable()
            ->assertJsonValidationErrors(['updatedAt']);
    }

    /** 作成で updatedAt は拒否する */
    public function test_article_store_rejects_updated_at(): void
    {
        Sanctum::actingAs(User::factory()->admin()->create());

        $this->postJson('/api/admin/articles', [
            'title' => 'New',
            'slug' => 'new-article-lock',
            'body' => '<p>x</p>',
            'status' => ContentStatus::Draft->value,
            'visibility' => Visibility::Public->value,
            'updatedAt' => '2026-09-21T00:00:00Z',
            'categoryIds' => [],
            'tagIds' => [],
        ])->assertUnprocessable()
            ->assertJsonValidationErrors(['updatedAt']);
    }

    /** 固定ページも不一致は 409 */
    public function test_page_update_rejects_stale_updated_at(): void
    {
        Sanctum::actingAs(User::factory()->admin()->create());
        $page = Page::factory()->create(['page_type' => 'normal']);

        $this->putJson('/api/admin/pages/'.$page->id, [
            'title' => 'After',
            'slug' => $page->slug,
            'pageType' => 'normal',
            'status' => ContentStatus::Draft->value,
            'visibility' => Visibility::Public->value,
            'updatedAt' => '2000-01-01T00:00:00+00:00',
        ])->assertStatus(409)
            ->assertJsonPath('message', __('admin.errors.content_update_conflict'));
    }
}
