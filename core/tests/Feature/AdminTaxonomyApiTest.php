<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Models\Article;
use App\Models\Category;
use App\Models\Tag;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

/**
 * 管理 Taxonomy API の削除契約（HTTP）
 *
 * 仕様: 記事に付いていてもカテゴリ／タグは消せる。記事は残り、紐づけだけ外れる
 */
class AdminTaxonomyApiTest extends TestCase
{
    use RefreshDatabase;

    /** 管理者ユーザーを 1 件作成する */
    private function admin(): User
    {
        return User::factory()->admin()->create();
    }

    /** 記事に付いたカテゴリでも削除でき、記事は残る */
    public function test_delete_category_in_use_succeeds_and_detaches_from_article(): void
    {
        Sanctum::actingAs($this->admin());

        $category = Category::factory()->create();
        $article = Article::factory()->create();
        $article->categories()->sync([$category->id]);

        $this->deleteJson('/api/admin/taxonomy/categories/'.$category->id)
            ->assertNoContent();

        $this->assertDatabaseMissing('categories', ['id' => $category->id]);
        $this->assertDatabaseHas('articles', ['id' => $article->id]);
        $this->assertDatabaseMissing('article_category', [
            'article_id' => $article->id,
            'category_id' => $category->id,
        ]);
    }

    /** 未使用カテゴリも削除できる */
    public function test_delete_unused_category_succeeds(): void
    {
        Sanctum::actingAs($this->admin());

        $category = Category::factory()->create();

        $this->deleteJson('/api/admin/taxonomy/categories/'.$category->id)
            ->assertNoContent();

        $this->assertDatabaseMissing('categories', ['id' => $category->id]);
    }

    /** 記事に付いたタグでも削除でき、記事は残る */
    public function test_delete_tag_in_use_succeeds_and_detaches_from_article(): void
    {
        Sanctum::actingAs($this->admin());

        $tag = Tag::factory()->create();
        $article = Article::factory()->create();
        $article->tags()->sync([$tag->id]);

        $this->deleteJson('/api/admin/taxonomy/tags/'.$tag->id)
            ->assertNoContent();

        $this->assertDatabaseMissing('tags', ['id' => $tag->id]);
        $this->assertDatabaseHas('articles', ['id' => $article->id]);
        $this->assertDatabaseMissing('article_tag', [
            'article_id' => $article->id,
            'tag_id' => $tag->id,
        ]);
    }

    /** 未使用タグも削除できる */
    public function test_delete_unused_tag_succeeds(): void
    {
        Sanctum::actingAs($this->admin());

        $tag = Tag::factory()->create();

        $this->deleteJson('/api/admin/taxonomy/tags/'.$tag->id)
            ->assertNoContent();

        $this->assertDatabaseMissing('tags', ['id' => $tag->id]);
    }
}
