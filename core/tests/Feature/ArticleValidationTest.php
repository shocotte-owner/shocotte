<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Enums\ContentStatus;
use App\Enums\Visibility;
use App\Models\Article;
use App\Models\User;
use App\Support\ContentHtmlLimits;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

/**
 * 記事Domain validationのHTTP契約
 */
class ArticleValidationTest extends TestCase
{
    use RefreshDatabase;

    /** 使用済みslugはDomain Serviceから422へ変換される */
    public function test_store_rejects_duplicate_slug(): void
    {
        Article::factory()->create(['slug' => 'already-used']);
        Sanctum::actingAs(User::factory()->editor()->create());

        $this->postJson('/api/admin/articles', $this->payload([
            'slug' => 'already-used',
        ]))->assertUnprocessable()
            ->assertJsonValidationErrors(['slug']);
    }

    /** 存在しないカテゴリ・タグはcamelCaseの422へ変換される */
    public function test_store_rejects_missing_taxonomies(): void
    {
        Sanctum::actingAs(User::factory()->editor()->create());

        $this->postJson('/api/admin/articles', $this->payload([
            'categoryIds' => [999],
            'tagIds' => [998],
        ]))->assertUnprocessable()
            ->assertJsonValidationErrors(['categoryIds.0', 'tagIds.0']);
    }

    /** body が上限を超えると 422 */
    public function test_store_rejects_body_over_html_limit(): void
    {
        Sanctum::actingAs(User::factory()->editor()->create());

        $this->postJson('/api/admin/articles', $this->payload([
            'body' => str_repeat('a', ContentHtmlLimits::BODY_MAX + 1),
        ]))->assertUnprocessable()
            ->assertJsonValidationErrors(['body']);
    }

    /** categoryIds が件数上限を超えると 422 */
    public function test_store_rejects_category_ids_over_limit(): void
    {
        Sanctum::actingAs(User::factory()->editor()->create());
        $ids = range(1, ContentHtmlLimits::CATEGORY_IDS_MAX + 1);

        $this->postJson('/api/admin/articles', $this->payload([
            'categoryIds' => $ids,
        ]))->assertUnprocessable()
            ->assertJsonValidationErrors(['categoryIds']);
    }

    /**
     * 有効な記事入力を返す
     *
     * @param  array<string, mixed> $overrides 上書き値
     * @return array<string, mixed>
     */
    private function payload(array $overrides = []): array
    {
        return [
            'title' => 'Article',
            'slug' => 'article',
            'body' => '<p>body</p>',
            'status' => ContentStatus::Draft->value,
            'visibility' => Visibility::Public->value,
            ...$overrides,
        ];
    }
}
