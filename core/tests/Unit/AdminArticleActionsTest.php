<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Domain\Article\Actions\CreateAdminArticleAction;
use App\Domain\Article\Actions\DeleteAdminArticleAction;
use App\Domain\Article\Actions\LoadAdminArticleAction;
use App\Domain\Article\Actions\UpdateAdminArticleAction;
use App\Enums\ContentStatus;
use App\Enums\Visibility;
use App\Models\Article;
use App\Models\Category;
use App\Models\Tag;
use App\Models\User;
use App\Support\ContentOptimisticLock;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/** 管理画面記事書き込み Action */
class AdminArticleActionsTest extends TestCase
{
    use RefreshDatabase;

    private CreateAdminArticleAction $create;

    private UpdateAdminArticleAction $update;

    private DeleteAdminArticleAction $delete;

    private LoadAdminArticleAction $load;

    /** {@inheritDoc} */
    protected function setUp(): void
    {
        parent::setUp();
        $this->create = $this->app->make(CreateAdminArticleAction::class);
        $this->update = $this->app->make(UpdateAdminArticleAction::class);
        $this->delete = $this->app->make(DeleteAdminArticleAction::class);
        $this->load = $this->app->make(LoadAdminArticleAction::class);
    }

    /** 作成時に author_id を固定し、カテゴリ/タグを sync する */
    public function test_create_syncs_taxonomies_and_sets_author(): void
    {
        $author = User::factory()->admin()->create();
        $category = Category::factory()->create();
        $tag = Tag::factory()->create();

        $article = $this->create->execute(
            [
                'title' => 'Test Article',
                'slug' => 'test-article',
                'body' => '<p>body</p>',
                'status' => ContentStatus::Draft->value,
                'visibility' => Visibility::Public->value,
            ],
            [$category->id],
            [$tag->id],
            $author->id,
        );

        $this->assertSame($author->id, $article->author_id);
        $this->assertSame([$category->id], $article->categories()->pluck('categories.id')->all());
        $this->assertSame([$tag->id], $article->tags()->pluck('tags.id')->all());
        $this->assertDatabaseHas('activity_logs', [
            'user_id' => $author->id,
            'action' => 'article.created',
            'subject_id' => $article->id,
        ]);
    }

    /** 更新時に sync で関連を張り替える */
    public function test_update_replaces_taxonomy_links(): void
    {
        $article = Article::factory()->create();
        $oldCategory = Category::factory()->create();
        $newCategory = Category::factory()->create();
        $actor = User::factory()->admin()->create();
        $article->categories()->sync([$oldCategory->id]);

        $this->update->execute(
            $article,
            [
                'title' => 'Updated Title',
                'updated_at' => ContentOptimisticLock::toWire($article->updated_at),
            ],
            [$newCategory->id],
            [],
            $actor->id,
        );

        $article->refresh();
        $this->assertSame(['ja' => 'Updated Title'], $article->title);
        $this->assertSame([$newCategory->id], $article->categories()->pluck('categories.id')->all());
        $this->assertSame([], $article->tags()->pluck('tags.id')->all());
        $this->assertDatabaseHas('activity_logs', [
            'user_id' => $actor->id,
            'action' => 'article.updated',
            'subject_id' => $article->id,
        ]);
    }

    /** 詳細用に categories / tags を先読みする */
    public function test_load_eager_loads_taxonomy_ids(): void
    {
        $article = Article::factory()->create();
        $category = Category::factory()->create();
        $tag = Tag::factory()->create();
        $article->categories()->sync([$category->id]);
        $article->tags()->sync([$tag->id]);
        $article->unsetRelations();

        $loaded = $this->load->execute($article);

        $this->assertTrue($loaded->relationLoaded('categories'));
        $this->assertTrue($loaded->relationLoaded('tags'));
        $this->assertSame([$category->id], $loaded->categories->pluck('id')->all());
    }

    /** 削除でレコードが消える */
    public function test_delete_removes_article(): void
    {
        $article = Article::factory()->create();
        $actor = User::factory()->admin()->create();

        $this->delete->execute($article, $actor->id);

        $this->assertDatabaseMissing('articles', ['id' => $article->id]);
        $this->assertDatabaseHas('activity_logs', [
            'user_id' => $actor->id,
            'action' => 'article.deleted',
            'subject_id' => $article->id,
        ]);
    }
}
