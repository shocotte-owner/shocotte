<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Enums\ContentStatus;
use App\Enums\Visibility;
use App\Models\Article;
use App\Models\Page;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/**
 * 公開予約の横断禁止事項（記事・通常ページ・sitemap・フォーム POST）
 *
 * フォーム resolve の予約ケースは {@see PublicResolveApiTest} に既にあるため重複しない
 */
final class PublicPublishSchedulingTest extends TestCase
{
    use RefreshDatabase;

    /** 公開予約の通常ページは resolve 404 */
    public function test_resolve_excludes_scheduled_normal_page(): void
    {
        Page::factory()->create([
            'slug' => 'scheduled-about',
            'page_type' => 'normal',
            'status' => ContentStatus::Published->value,
            'visibility' => Visibility::Public->value,
            'published_at' => now()->addDay(),
        ]);

        $this->getJson('/api/public/resolve/scheduled-about')->assertNotFound();
    }

    /** 公開予約の記事は resolve / show / index から除外 */
    public function test_scheduled_article_is_hidden_from_public_apis(): void
    {
        Article::factory()->create([
            'slug' => 'scheduled-post',
            'status' => ContentStatus::Published->value,
            'visibility' => Visibility::Public->value,
            'published_at' => now()->addDay(),
        ]);
        Article::factory()->create([
            'slug' => 'live-post',
            'status' => ContentStatus::Published->value,
            'visibility' => Visibility::Public->value,
            'published_at' => now()->subMinute(),
        ]);

        $this->getJson('/api/public/resolve/scheduled-post')->assertNotFound();
        $this->getJson('/api/articles/scheduled-post')->assertNotFound();

        $slugs = collect($this->getJson('/api/articles')->assertOk()->json('data'))
            ->pluck('slug')
            ->all();
        $this->assertNotContains('scheduled-post', $slugs);
        $this->assertContains('live-post', $slugs);
    }

    /** sitemap に予約コンテンツの slug を載せない */
    public function test_sitemap_excludes_scheduled_content(): void
    {
        Page::factory()->create([
            'slug' => 'live-page',
            'page_type' => 'normal',
            'status' => ContentStatus::Published->value,
            'visibility' => Visibility::Public->value,
            'published_at' => now()->subMinute(),
        ]);
        Page::factory()->create([
            'slug' => 'scheduled-page',
            'page_type' => 'normal',
            'status' => ContentStatus::Published->value,
            'visibility' => Visibility::Public->value,
            'published_at' => now()->addDay(),
        ]);
        Page::factory()->create([
            'slug' => 'scheduled-form',
            'page_type' => 'form',
            'status' => ContentStatus::Published->value,
            'visibility' => Visibility::Public->value,
            'published_at' => now()->addDay(),
            'form_parts' => [
                [
                    'fieldKey' => 'email',
                    'partType' => 'input_email',
                    'label' => 'メール',
                    'required' => true,
                ],
            ],
        ]);
        Article::factory()->create([
            'slug' => 'live-article',
            'status' => ContentStatus::Published->value,
            'visibility' => Visibility::Public->value,
            'published_at' => now()->subMinute(),
        ]);
        Article::factory()->create([
            'slug' => 'scheduled-article',
            'status' => ContentStatus::Published->value,
            'visibility' => Visibility::Public->value,
            'published_at' => now()->addDay(),
        ]);

        $response = $this->getJson('/api/public/sitemap')->assertOk();

        $this->assertContains('live-page', $response->json('pages'));
        $this->assertNotContains('scheduled-page', $response->json('pages'));
        $this->assertNotContains('scheduled-form', $response->json('forms'));
        $this->assertContains('live-article', $response->json('articles'));
        $this->assertNotContains('scheduled-article', $response->json('articles'));
    }

    /** 予約中フォームへの POST は 404（show と同じゲート） */
    public function test_scheduled_form_submit_returns_404(): void
    {
        Page::factory()->create([
            'slug' => 'scheduled-contact',
            'page_type' => 'form',
            'status' => ContentStatus::Published->value,
            'visibility' => Visibility::Public->value,
            'published_at' => now()->addDay(),
            'form_parts' => [
                [
                    'fieldKey' => 'email',
                    'partType' => 'input_email',
                    'label' => 'メール',
                    'required' => true,
                ],
            ],
        ]);

        $this->postJson('/api/forms/scheduled-contact', [
            'email' => 'a@example.com',
        ])->assertNotFound();
    }

    /** published_at が過去の通常ページ・記事は公開できる（境界） */
    public function test_public_apis_include_content_after_published_at(): void
    {
        Page::factory()->create([
            'slug' => 'live-about',
            'page_type' => 'normal',
            'status' => ContentStatus::Published->value,
            'visibility' => Visibility::Public->value,
            'published_at' => now()->subMinute(),
        ]);
        Article::factory()->create([
            'slug' => 'live-story',
            'status' => ContentStatus::Published->value,
            'visibility' => Visibility::Public->value,
            'published_at' => now()->subMinute(),
        ]);

        $this->getJson('/api/public/resolve/live-about')
            ->assertOk()
            ->assertJsonPath('kind', 'page')
            ->assertJsonPath('data.slug', 'live-about');

        // 個別記事は resolve ではなく articles show
        $this->getJson('/api/articles/live-story')
            ->assertOk()
            ->assertJsonPath('slug', 'live-story');
    }
}
