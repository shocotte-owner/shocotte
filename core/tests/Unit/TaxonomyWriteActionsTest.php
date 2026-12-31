<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Domain\Taxonomy\Actions\CreateCategoryAction;
use App\Domain\Taxonomy\Actions\CreateTagAction;
use App\Domain\Taxonomy\Actions\DeleteCategoryAction;
use App\Domain\Taxonomy\Actions\DeleteTagAction;
use App\Domain\Taxonomy\Actions\UpdateCategoryAction;
use App\Domain\Taxonomy\Actions\UpdateTagAction;
use App\Models\Category;
use App\Models\Tag;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;
use Throwable;

/** タクソノミ書き込み Action */
class TaxonomyWriteActionsTest extends TestCase
{
    use RefreshDatabase;

    private CreateCategoryAction $createCategory;

    private DeleteCategoryAction $deleteCategory;

    private CreateTagAction $createTag;

    private DeleteTagAction $deleteTag;

    private UpdateCategoryAction $updateCategory;

    private UpdateTagAction $updateTag;

    private User $actor;

    /** {@inheritDoc} */
    protected function setUp(): void
    {
        parent::setUp();
        $this->createCategory = $this->app->make(CreateCategoryAction::class);
        $this->deleteCategory = $this->app->make(DeleteCategoryAction::class);
        $this->createTag = $this->app->make(CreateTagAction::class);
        $this->deleteTag = $this->app->make(DeleteTagAction::class);
        $this->updateCategory = $this->app->make(UpdateCategoryAction::class);
        $this->updateTag = $this->app->make(UpdateTagAction::class);
        $this->actor = User::factory()->admin()->create();
    }

    /**
     * カテゴリを作成し操作履歴を残す
     *
     * @throws Throwable 失敗した場合.
     */
    public function test_create_category_persists_record(): void
    {
        $category = $this->createCategory->execute([
            'name' => 'News',
            'slug' => 'news',
        ], $this->actor->id);

        $this->assertDatabaseHas('categories', ['id' => $category->id, 'slug' => 'news']);
        $this->assertDatabaseHas('activity_logs', [
            'user_id' => $this->actor->id,
            'action' => 'category.created',
            'subject_id' => $category->id,
        ]);
    }

    /**
     * slug 未指定なら name から生成する（Controller で補完しない契約）
     *
     * @throws Throwable 失敗した場合.
     */
    public function test_create_category_fills_slug_from_name_when_omitted(): void
    {
        $category = $this->createCategory->execute([
            'name' => 'Hello World',
        ], $this->actor->id);

        $this->assertDatabaseHas('categories', [
            'id' => $category->id,
            'slug' => 'hello-world',
        ]);
    }

    /**
     * 明示 slug は name 由来で上書きしない
     *
     * @throws Throwable 失敗した場合.
     */
    public function test_create_category_keeps_explicit_slug(): void
    {
        $category = $this->createCategory->execute([
            'name' => 'Hello World',
            'slug' => 'custom-slug',
        ], $this->actor->id);

        $this->assertSame('custom-slug', $category->slug);
    }

    /**
     * カテゴリを削除し操作履歴を残す
     *
     * @throws Throwable 失敗した場合.
     */
    public function test_delete_category_removes_record(): void
    {
        $category = Category::factory()->create();
        $categoryId = $category->id;

        $this->deleteCategory->execute($category, $this->actor->id);

        $this->assertDatabaseMissing('categories', ['id' => $categoryId]);
        $this->assertDatabaseHas('activity_logs', [
            'user_id' => $this->actor->id,
            'action' => 'category.deleted',
            'subject_id' => $categoryId,
        ]);
    }

    /**
     * タグを作成し操作履歴を残す
     *
     * @throws Throwable 失敗した場合.
     */
    public function test_create_tag_persists_record(): void
    {
        $tag = $this->createTag->execute([
            'name' => 'PHP',
            'slug' => 'php',
        ], $this->actor->id);

        $this->assertDatabaseHas('tags', ['id' => $tag->id, 'slug' => 'php']);
        $this->assertDatabaseHas('activity_logs', [
            'user_id' => $this->actor->id,
            'action' => 'tag.created',
            'subject_id' => $tag->id,
        ]);
    }

    /**
     * タグを削除し操作履歴を残す
     *
     * @throws Throwable 失敗した場合.
     */
    public function test_delete_tag_removes_record(): void
    {
        $tag = Tag::factory()->create();
        $tagId = $tag->id;

        $this->deleteTag->execute($tag, $this->actor->id);

        $this->assertDatabaseMissing('tags', ['id' => $tagId]);
        $this->assertDatabaseHas('activity_logs', [
            'user_id' => $this->actor->id,
            'action' => 'tag.deleted',
            'subject_id' => $tagId,
        ]);
    }

    /**
     * カテゴリを更新し操作履歴を残す
     *
     * @throws Throwable 失敗した場合.
     */
    public function test_update_category_persists_changes(): void
    {
        $category = Category::factory()->create(['name' => 'Old', 'slug' => 'old']);

        $updated = $this->updateCategory->execute($category, [
            'name' => ['ja' => 'New'],
            'slug' => 'new',
        ], $this->actor->id);

        $this->assertSame(['ja' => 'New'], $updated->name);
        $this->assertDatabaseHas('categories', ['id' => $category->id, 'slug' => 'new']);
        $this->assertDatabaseHas('activity_logs', [
            'user_id' => $this->actor->id,
            'action' => 'category.updated',
            'subject_id' => $category->id,
        ]);
    }

    /**
     * タグを更新し操作履歴を残す
     *
     * @throws Throwable 失敗した場合.
     */
    public function test_update_tag_persists_changes(): void
    {
        $tag = Tag::factory()->create(['name' => 'Old', 'slug' => 'old']);

        $updated = $this->updateTag->execute($tag, [
            'name' => ['ja' => 'New'],
            'slug' => 'new',
        ], $this->actor->id);

        $this->assertSame(['ja' => 'New'], $updated->name);
        $this->assertDatabaseHas('tags', ['id' => $tag->id, 'slug' => 'new']);
        $this->assertDatabaseHas('activity_logs', [
            'user_id' => $this->actor->id,
            'action' => 'tag.updated',
            'subject_id' => $tag->id,
        ]);
    }
}
