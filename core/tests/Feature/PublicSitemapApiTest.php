<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Enums\ContentStatus;
use App\Enums\Visibility;
use App\Models\Article;
use App\Models\Page;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/** GET /api/public/sitemap */
class PublicSitemapApiTest extends TestCase
{
    use RefreshDatabase;

    /** 公開コンテンツ slug のみ返す（会員限定は除外） */
    public function test_public_sitemap_returns_public_slugs_only(): void
    {
        Page::factory()->create([
            'slug' => 'about',
            'page_type' => 'normal',
            'status' => ContentStatus::Published,
            'visibility' => Visibility::Public,
        ]);
        Page::factory()->create([
            'slug' => 'members-only',
            'page_type' => 'normal',
            'status' => ContentStatus::Published,
            'visibility' => Visibility::Member,
        ]);
        Page::factory()->create([
            'slug' => 'contact',
            'page_type' => 'form',
            'status' => ContentStatus::Published,
            'visibility' => Visibility::Public,
        ]);
        Page::factory()->create([
            'slug' => 'news-hub',
            'page_type' => 'articles',
            'status' => ContentStatus::Published,
            'visibility' => Visibility::Public,
        ]);
        Article::factory()->create([
            'slug' => 'hello',
            'status' => ContentStatus::Published,
            'visibility' => Visibility::Public,
        ]);
        Article::factory()->create([
            'slug' => 'secret',
            'status' => ContentStatus::Published,
            'visibility' => Visibility::Member,
        ]);

        $response = $this->getJson('/api/public/sitemap')->assertOk();

        $this->assertSame(['about', 'news-hub'], $response->json('pages'));
        $this->assertSame(['contact'], $response->json('forms'));
        $this->assertSame(['hello'], $response->json('articles'));
    }
}
