<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Enums\ContentStatus;
use App\Models\Article;
use App\Models\Category;
use App\Models\Tag;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

/**
 * 記事 status 専用更新 API（クイック公開）の契約を固定する
 */
class ArticleStatusUpdateTest extends TestCase
{
    use RefreshDatabase;

    /** editor が draft 記事を published にできる */
    public function test_editor_can_publish_draft_article(): void
    {
        $article = Article::factory()->create([
            'status' => ContentStatus::Draft->value,
        ]);
        Sanctum::actingAs(User::factory()->editor()->create());

        $this->patchJson('/api/admin/articles/'.$article->id.'/status', [
            'status' => 'published',
        ])->assertOk()
            ->assertJsonPath('status', 'published');

        $this->assertDatabaseHas('articles', [
            'id' => $article->id,
            'status' => ContentStatus::Published->value,
        ]);
    }

    /** status 更新後もカテゴリ/タグは保持される */
    public function test_publish_preserves_categories_and_tags(): void
    {
        $article = Article::factory()->create([
            'status' => ContentStatus::Draft->value,
        ]);
        $category = Category::factory()->create();
        $tag = Tag::factory()->create();
        $article->categories()->sync([$category->id]);
        $article->tags()->sync([$tag->id]);

        Sanctum::actingAs(User::factory()->editor()->create());

        $this->patchJson('/api/admin/articles/'.$article->id.'/status', [
            'status' => 'published',
        ])->assertOk();

        $article->refresh();
        $this->assertSame([$category->id], $article->categories()->pluck('categories.id')->all());
        $this->assertSame([$tag->id], $article->tags()->pluck('tags.id')->all());
    }

    /** 不正な status は 422 */
    public function test_invalid_status_returns_422(): void
    {
        $article = Article::factory()->create([
            'status' => ContentStatus::Draft->value,
        ]);
        Sanctum::actingAs(User::factory()->editor()->create());

        $this->patchJson('/api/admin/articles/'.$article->id.'/status', [
            'status' => 'invalid',
        ])->assertUnprocessable()
            ->assertJsonValidationErrors(['status']);
    }
}
