<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Enums\ContentStatus;
use App\Enums\Visibility;
use App\Models\Article;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

/**
 * 記事表示順 API と公開一覧順
 */
class ArticleOrderApiTest extends TestCase
{
    use RefreshDatabase;

    /**
     * 表示順 API と通常一覧は同じ順を返し、全 ID と revision で連番保存する
     */
    public function test_article_order_api_reorders_all_articles_and_updates_default_admin_order(): void
    {
        Sanctum::actingAs(User::factory()->editor()->create());

        $older = $this->createPublishedArticle('order-older', now()->subDays(2));
        $middle = $this->createPublishedArticle('order-middle', now()->subDay());
        $newer = $this->createPublishedArticle('order-newer', now());

        $adminIds = collect(
            $this->getJson('/api/admin/articles')->assertOk()->json('data'),
        )->pluck('id')->all();
        $this->assertSame([$newer->id, $middle->id, $older->id], $adminIds);

        $snapshot = $this->getJson('/api/admin/articles/order')
            ->assertOk()
            ->assertJsonPath('orderedIds.0', $newer->id)
            ->assertJsonPath('orderedIds.1', $middle->id)
            ->assertJsonPath('orderedIds.2', $older->id)
            ->assertJsonMissingPath('items');
        $revision = (string) $snapshot->json('revision');
        $this->assertSame(64, strlen($revision));

        $this->putJson('/api/admin/articles/order', [
            'orderedIds' => [$middle->id, $older->id, $newer->id],
            'revision' => $revision,
        ])->assertNoContent();

        $this->assertSame(0, $middle->fresh()->sort_order);
        $this->assertSame(1, $older->fresh()->sort_order);
        $this->assertSame(2, $newer->fresh()->sort_order);

        $this->getJson('/api/admin/articles/order')
            ->assertOk()
            ->assertJsonPath('orderedIds.0', $middle->id)
            ->assertJsonPath('orderedIds.1', $older->id)
            ->assertJsonPath('orderedIds.2', $newer->id);

        $adminIdsAfter = collect(
            $this->getJson('/api/admin/articles')->assertOk()->json('data'),
        )->pluck('id')->all();
        $this->assertSame([$middle->id, $older->id, $newer->id], $adminIdsAfter);

        $explicitIds = collect(
            $this->getJson('/api/admin/articles?sort=updatedAt&dir=desc')
                ->assertOk()
                ->json('data'),
        )->pluck('id')->all();
        $this->assertSame([$newer->id, $middle->id, $older->id], $explicitIds);

        $unset = $this->createPublishedArticle('order-unset', now());
        $adminIdsWithUnset = collect(
            $this->getJson('/api/admin/articles')->assertOk()->json('data'),
        )->pluck('id')->all();
        $this->assertSame(
            [$middle->id, $older->id, $newer->id, $unset->id],
            $adminIdsWithUnset,
        );
        $this->getJson('/api/admin/articles/order')
            ->assertOk()
            ->assertJsonPath('orderedIds', $adminIdsWithUnset);

        $publicIds = collect(
            $this->getJson('/api/articles')->assertOk()->json('data'),
        )->pluck('id')->all();
        $this->assertSame(
            [$unset->id, $middle->id, $older->id, $newer->id],
            $publicIds,
        );
    }

    /**
     * 全件未設定なら公開日時降順を維持し、未設定の新規は先頭へ置く
     */
    public function test_public_list_keeps_published_at_order_and_unset_sort_first(): void
    {
        $older = $this->createPublishedArticle('pub-older', now()->subDays(2));
        $newer = $this->createPublishedArticle('pub-newer', now()->subDay());
        $manual = $this->createPublishedArticle('pub-manual', now()->subDays(3));
        $manual->forceFill(['sort_order' => 0])->save();

        $unsetNewest = $this->createPublishedArticle('pub-unset-new', now());

        $ids = collect(
            $this->getJson('/api/articles')->assertOk()->json('data'),
        )->pluck('id')->all();

        $this->assertSame(
            [$unsetNewest->id, $newer->id, $older->id, $manual->id],
            $ids,
        );
    }

    /**
     * 表示順ページ行は指定 ID だけを入力順・通常一覧と同じ Resource で返す
     */
    public function test_article_order_items_returns_requested_rows_in_input_order(): void
    {
        Sanctum::actingAs(User::factory()->editor()->create());

        $first = $this->createPublishedArticle('order-items-first', now()->subDay());
        $second = $this->createPublishedArticle('order-items-second', now());
        $third = $this->createPublishedArticle('order-items-third', now()->addDay());

        $query = http_build_query(['ids' => [$third->id, $first->id]]);
        $this->getJson('/api/admin/articles/order/items?'.$query)
            ->assertOk()
            ->assertJsonCount(2, 'items')
            ->assertJsonPath('items.0.id', $third->id)
            ->assertJsonPath('items.0.slug', 'order-items-third')
            ->assertJsonPath('items.1.id', $first->id)
            ->assertJsonPath('items.1.slug', 'order-items-first')
            ->assertJsonMissing(['items' => [['id' => $second->id]]]);

        $duplicateQuery = http_build_query(['ids' => [$first->id, $first->id]]);
        $this->getJson('/api/admin/articles/order/items?'.$duplicateQuery)
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['ids.1']);

        $missingQuery = http_build_query(['ids' => [$third->id + 1000]]);
        $this->getJson('/api/admin/articles/order/items?'.$missingQuery)
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['ids.0']);
    }

    /**
     * 古い revision と不完全な ID 集合を拒否する
     */
    public function test_article_order_api_rejects_stale_revision_and_incomplete_ids(): void
    {
        Sanctum::actingAs(User::factory()->editor()->create());

        $first = $this->createPublishedArticle('conflict-first', now()->subDay());
        $second = $this->createPublishedArticle('conflict-second', now());
        $revision = (string) $this->getJson('/api/admin/articles/order')
            ->assertOk()
            ->json('revision');

        $this->putJson('/api/admin/articles/order', [
            'orderedIds' => [$first->id, $second->id],
            'revision' => $revision,
        ])->assertNoContent();

        $this->putJson('/api/admin/articles/order', [
            'orderedIds' => [$second->id, $first->id],
            'revision' => $revision,
        ])->assertConflict();

        $freshRevision = (string) $this->getJson('/api/admin/articles/order')
            ->assertOk()
            ->json('revision');
        $this->putJson('/api/admin/articles/order', [
            'orderedIds' => [$first->id],
            'revision' => $freshRevision,
        ])->assertUnprocessable()->assertJsonValidationErrors(['orderedIds']);
    }

    /**
     * 公開済み記事を作る
     *
     * @param string $slug        スラッグ
     * @param mixed  $publishedAt 公開日時
     */
    private function createPublishedArticle(string $slug, mixed $publishedAt): Article
    {
        return Article::factory()->create([
            'slug' => $slug,
            'status' => ContentStatus::Published->value,
            'visibility' => Visibility::Public->value,
            'published_at' => $publishedAt,
            'updated_at' => $publishedAt,
        ]);
    }
}
