<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Enums\ContentStatus;
use App\Enums\Visibility;
use App\Models\Article;
use App\Models\Page;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/**
 * Page / Article の scopePublished（公開予約・下書きの境界）
 */
final class PublishedScopeSchedulingTest extends TestCase
{
    use RefreshDatabase;

    /** published + 未来 published_at は Page::published に含まれない */
    public function test_page_scope_excludes_future_published_at(): void
    {
        Page::factory()->create([
            'slug' => 'future-page',
            'status' => ContentStatus::Published->value,
            'visibility' => Visibility::Public->value,
            'published_at' => now()->addDay(),
        ]);

        $this->assertSame(0, Page::query()->published()->where('slug', 'future-page')->count());
    }

    /** published_at null は即時公開として含まれる */
    public function test_page_scope_includes_null_published_at(): void
    {
        Page::factory()->create([
            'slug' => 'immediate-page',
            'status' => ContentStatus::Published->value,
            'visibility' => Visibility::Public->value,
            'published_at' => null,
        ]);

        $this->assertSame(1, Page::query()->published()->where('slug', 'immediate-page')->count());
    }

    /** published_at 過去は含まれる */
    public function test_page_scope_includes_past_published_at(): void
    {
        Page::factory()->create([
            'slug' => 'past-page',
            'status' => ContentStatus::Published->value,
            'visibility' => Visibility::Public->value,
            'published_at' => now()->subMinute(),
        ]);

        $this->assertSame(1, Page::query()->published()->where('slug', 'past-page')->count());
    }

    /** draft は published_at 過去でも含まれない（禁止: 日時だけでは公開しない） */
    public function test_page_scope_excludes_draft_even_with_past_published_at(): void
    {
        Page::factory()->create([
            'slug' => 'draft-page',
            'status' => ContentStatus::Draft->value,
            'visibility' => Visibility::Public->value,
            'published_at' => now()->subDay(),
        ]);

        $this->assertSame(0, Page::query()->published()->where('slug', 'draft-page')->count());
    }

    /** published + 未来 published_at は Article::published に含まれない */
    public function test_article_scope_excludes_future_published_at(): void
    {
        Article::factory()->create([
            'slug' => 'future-article',
            'status' => ContentStatus::Published->value,
            'visibility' => Visibility::Public->value,
            'published_at' => now()->addDay(),
        ]);

        $this->assertSame(0, Article::query()->published()->where('slug', 'future-article')->count());
    }

    /** Article: null / 過去は含まれ、draft は含まれない */
    public function test_article_scope_null_past_and_draft_boundaries(): void
    {
        Article::factory()->create([
            'slug' => 'immediate-article',
            'status' => ContentStatus::Published->value,
            'visibility' => Visibility::Public->value,
            'published_at' => null,
        ]);
        Article::factory()->create([
            'slug' => 'past-article',
            'status' => ContentStatus::Published->value,
            'visibility' => Visibility::Public->value,
            'published_at' => now()->subMinute(),
        ]);
        Article::factory()->create([
            'slug' => 'draft-article',
            'status' => ContentStatus::Draft->value,
            'visibility' => Visibility::Public->value,
            'published_at' => now()->subDay(),
        ]);

        $this->assertSame(1, Article::query()->published()->where('slug', 'immediate-article')->count());
        $this->assertSame(1, Article::query()->published()->where('slug', 'past-article')->count());
        $this->assertSame(0, Article::query()->published()->where('slug', 'draft-article')->count());
    }
}
