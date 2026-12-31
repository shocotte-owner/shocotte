<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Enums\ContentStatus;
use App\Enums\Visibility;
use App\Models\Article;
use App\Models\Category;
use App\Models\Media;
use App\Models\Page;
use App\Models\Setting;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

/**
 * 公開 slug 解決 API と TOP ページ API
 */
class PublicResolveApiTest extends TestCase
{
    use RefreshDatabase;

    /** 通常固定ページを page kind で返す */
    public function test_resolve_returns_normal_page(): void
    {
        $page = Page::factory()->create([
            'slug' => 'about',
            'page_type' => 'normal',
            'visibility' => Visibility::Public->value,
        ]);

        $this->getJson('/api/public/resolve/about')
            ->assertOk()
            ->assertJsonPath('kind', 'page')
            ->assertJsonPath('data.slug', $page->slug)
            ->assertJsonPath('data.title', $page->title['ja']);
    }

    /** 通常固定の eyebrow / lead を公開 resolve で返す（空は null） */
    public function test_resolve_returns_page_eyebrow_and_lead(): void
    {
        Page::factory()->create([
            'slug' => 'about-parts',
            'page_type' => 'normal',
            'visibility' => Visibility::Public->value,
            'eyebrow' => ['ja' => '書肆', 'en' => 'Folio'],
            'lead' => ['ja' => '短いリード', 'en' => 'Short lead'],
        ]);

        $this->getJson('/api/public/resolve/about-parts')
            ->assertOk()
            ->assertJsonPath('kind', 'page')
            ->assertJsonPath('data.eyebrow', '書肆')
            ->assertJsonPath('data.lead', '短いリード');

        Page::factory()->create([
            'slug' => 'about-empty-parts',
            'page_type' => 'normal',
            'visibility' => Visibility::Public->value,
            'eyebrow' => null,
            'lead' => null,
        ]);

        $this->getJson('/api/public/resolve/about-empty-parts')
            ->assertOk()
            ->assertJsonPath('data.eyebrow', null)
            ->assertJsonPath('data.lead', null);
    }

    /** 通常固定の CTA / heroMediaUrl を公開 resolve で返す */
    public function test_resolve_returns_page_cta_and_hero_media_url(): void
    {
        $media = Media::factory()->create([
            'mime_type' => 'image/jpeg',
            'path' => 'media/e2e-page-hero.jpg',
        ]);

        Page::factory()->create([
            'slug' => 'about-cta',
            'page_type' => 'normal',
            'visibility' => Visibility::Public->value,
            'hero_media_id' => $media->id,
            'cta_label' => ['ja' => 'お問い合わせ', 'en' => 'Contact'],
            'cta_href' => '/contact',
        ]);

        $this->getJson('/api/public/resolve/about-cta')
            ->assertOk()
            ->assertJsonPath('kind', 'page')
            ->assertJsonPath('data.heroMediaUrl', '/storage/media/e2e-page-hero.jpg')
            ->assertJsonPath('data.ctaLabel', 'お問い合わせ')
            ->assertJsonPath('data.ctaHref', '/contact');
    }

    /** 記事一覧ハブを articles_hub kind で返す */
    public function test_resolve_returns_articles_hub(): void
    {
        Page::factory()->create([
            'slug' => 'news',
            'page_type' => 'articles',
            'eyebrow' => ['ja' => 'お知らせ', 'en' => 'News'],
            'body' => '<p>最新記事</p>',
            'visibility' => Visibility::Public->value,
        ]);

        Article::factory()->create(['visibility' => Visibility::Public->value]);

        $response = $this->getJson('/api/public/resolve/news')->assertOk();

        $response->assertJsonPath('kind', 'articles_hub')
            ->assertJsonPath('data.slug', 'news')
            ->assertJsonPath('data.eyebrow', 'お知らせ')
            ->assertJsonPath('data.introHtml', '<p>最新記事</p>')
            ->assertJsonCount(1, 'data.articles.data');
    }

    /** 記事一覧ハブの eyebrow 未設定は null（lead は body＝introHtml のまま） */
    public function test_resolve_articles_hub_eyebrow_null_when_unset(): void
    {
        Page::factory()->create([
            'slug' => 'hub-no-eyebrow',
            'page_type' => 'articles',
            'eyebrow' => null,
            'visibility' => Visibility::Public->value,
        ]);

        $this->getJson('/api/public/resolve/hub-no-eyebrow')
            ->assertOk()
            ->assertJsonPath('kind', 'articles_hub')
            ->assertJsonPath('data.eyebrow', null);
    }

    /** 記事一覧ハブはカテゴリで絞り込める */
    public function test_resolve_articles_hub_filters_by_category(): void
    {
        $essay = Category::factory()->create(['slug' => 'essay-demo']);
        $review = Category::factory()->create(['slug' => 'review-demo']);

        Page::factory()->create([
            'slug' => 'essay-hub',
            'page_type' => 'articles',
            'filter_category_id' => $essay->id,
            'visibility' => Visibility::Public->value,
        ]);

        $essayArticle = Article::factory()->create([
            'slug' => 'essay-only',
            'visibility' => Visibility::Public->value,
        ]);
        $essayArticle->categories()->sync([$essay->id]);

        $reviewArticle = Article::factory()->create([
            'slug' => 'review-only',
            'visibility' => Visibility::Public->value,
        ]);
        $reviewArticle->categories()->sync([$review->id]);

        $this->getJson('/api/public/resolve/essay-hub')
            ->assertOk()
            ->assertJsonPath('kind', 'articles_hub')
            ->assertJsonCount(1, 'data.articles.data')
            ->assertJsonPath('data.articles.data.0.slug', 'essay-only');
    }

    /** フォームは form kind と canonical_path を返す */
    public function test_resolve_returns_form_with_canonical_path(): void
    {
        Page::factory()->create([
            'slug' => 'contact',
            'page_type' => 'form',
            'eyebrow' => ['ja' => 'お問い合わせ', 'en' => 'Contact'],
            'visibility' => Visibility::Public->value,
            'success_message' => '送信完了',
            'form_parts' => [
                [
                    'fieldKey' => 'email',
                    'partType' => 'input_email',
                    'label' => 'メール',
                    'required' => true,
                ],
            ],
        ]);

        $response = $this->getJson('/api/public/resolve/contact')
            ->assertOk()
            ->assertJsonPath('kind', 'form')
            ->assertJsonPath('canonicalPath', '/forms/contact')
            ->assertJsonPath('data.slug', 'contact')
            ->assertJsonPath('data.eyebrow', 'お問い合わせ')
            ->assertJsonPath('data.successMessage', '送信完了')
            ->assertJsonPath('data.parts.0.partType', 'input_email');

        $this->assertSame(
            ['id', 'title', 'slug', 'eyebrow', 'body', 'metaTitle', 'metaDescription', 'successMessage', 'parts'],
            array_keys($response->json('data')),
        );
    }

    /** 予約 slug は 404（articles は親 Page 解決のため含めない） */
    public function test_resolve_rejects_reserved_slug(): void
    {
        foreach ([
            'admin',
            'member',
            'forms',
            'api',
            'resolve',
            'storage',
            'sanctum',
            'mcp',
            '_next',
            'MeMbEr',
        ] as $slug) {
            $this->getJson('/api/public/resolve/'.$slug)->assertNotFound();
        }
    }

    /** 親 Page が無い articles は 404 */
    public function test_resolve_articles_without_parent_page_is_not_found(): void
    {
        $this->getJson('/api/public/resolve/articles')->assertNotFound();
    }

    /** 会員限定固定ページは未ログインで 404 */
    public function test_resolve_hides_member_only_page_for_guest(): void
    {
        Page::factory()->create([
            'slug' => 'members-only',
            'page_type' => 'normal',
            'visibility' => Visibility::Member->value,
        ]);

        $this->getJson('/api/public/resolve/members-only')->assertNotFound();
    }

    /** 会員限定固定ページはログイン済みで返す */
    public function test_resolve_shows_member_only_page_for_member(): void
    {
        Page::factory()->create([
            'slug' => 'members-only',
            'page_type' => 'normal',
            'visibility' => Visibility::Member->value,
        ]);

        Sanctum::actingAs(User::factory()->create());

        $this->getJson('/api/public/resolve/members-only')->assertOk();
    }

    /** TOP API はセクションが空なら記事一覧を載せない */
    public function test_top_returns_sections_without_articles_when_sections_empty(): void
    {
        Setting::updateOrCreate(['key' => 'site_name'], ['value' => 'Demo', 'public_visible' => true]);
        Setting::updateOrCreate(['key' => 'site_description'], ['value' => '説明文', 'public_visible' => true]);

        Article::factory()->create(['visibility' => Visibility::Public->value]);

        $this->getJson('/api/public/top')
            ->assertOk()
            ->assertJsonPath('mode', 'sections')
            ->assertJsonPath('data.siteName', 'Demo')
            ->assertJsonPath('data.siteDescription', '説明文')
            ->assertJsonPath('sections', [])
            ->assertJsonMissingPath('data.articles');
    }

    /** top_page_display=page で公開済み固定ページを TOP にする */
    public function test_top_returns_published_page_when_display_is_page(): void
    {
        Setting::updateOrCreate(['key' => 'top_page_display'], ['value' => 'page', 'public_visible' => true]);
        Setting::updateOrCreate(['key' => 'top_page_slug'], ['value' => 'about', 'public_visible' => true]);

        Page::factory()->create([
            'slug' => 'about',
            'page_type' => 'normal',
            'title' => 'About Us',
            'visibility' => Visibility::Public->value,
        ]);

        $this->getJson('/api/public/top')
            ->assertOk()
            ->assertJsonPath('mode', 'page')
            ->assertJsonPath('data.page.slug', 'about')
            ->assertJsonPath('data.page.title', 'About Us')
            ->assertJsonPath('sections', []);
    }

    /** 未公開 slug の page 表示は sections へ落とす */
    public function test_top_falls_back_to_sections_when_page_slug_is_unpublished(): void
    {
        Setting::updateOrCreate(['key' => 'top_page_display'], ['value' => 'page', 'public_visible' => true]);
        Setting::updateOrCreate(['key' => 'top_page_slug'], ['value' => 'draft-about', 'public_visible' => true]);

        Page::factory()->create([
            'slug' => 'draft-about',
            'page_type' => 'normal',
            'status' => ContentStatus::Draft,
            'visibility' => Visibility::Public->value,
        ]);

        $this->getJson('/api/public/top')
            ->assertOk()
            ->assertJsonPath('mode', 'sections')
            ->assertJsonMissingPath('data.page');
    }

    /** 旧 top_page_display=article は TOP を記事本文にしない */
    public function test_top_ignores_legacy_article_display_mode(): void
    {
        Setting::updateOrCreate(['key' => 'top_page_display'], ['value' => 'article', 'public_visible' => true]);
        Setting::updateOrCreate(['key' => 'top_page_slug'], ['value' => 'hello', 'public_visible' => false]);

        Article::factory()->create([
            'slug' => 'hello',
            'visibility' => Visibility::Public->value,
        ]);

        $this->getJson('/api/public/top')
            ->assertOk()
            ->assertJsonPath('mode', 'sections')
            ->assertJsonMissingPath('data.article');
    }

    /** 未公開固定ページは 404 */
    public function test_resolve_excludes_draft_page(): void
    {
        Page::factory()->create([
            'slug' => 'draft-page',
            'page_type' => 'normal',
            'status' => ContentStatus::Draft,
            'visibility' => Visibility::Public->value,
        ]);

        $this->getJson('/api/public/resolve/draft-page')->assertNotFound();
    }

    /** 下書きのフォームページは 404 */
    public function test_resolve_excludes_draft_form_page(): void
    {
        Page::factory()->create([
            'slug' => 'draft-form',
            'page_type' => 'form',
            'status' => ContentStatus::Draft,
            'visibility' => Visibility::Public->value,
            'form_parts' => [
                [
                    'fieldKey' => 'email',
                    'partType' => 'input_email',
                    'label' => 'メール',
                    'required' => true,
                ],
            ],
        ]);

        $this->getJson('/api/public/resolve/draft-form')->assertNotFound();
        $this->getJson('/api/forms/draft-form')->assertNotFound();
    }

    /** 公開予約（未来の published_at）のフォームは 404 */
    public function test_resolve_excludes_scheduled_form_page(): void
    {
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

        $this->getJson('/api/public/resolve/scheduled-form')->assertNotFound();
        $this->getJson('/api/forms/scheduled-form')->assertNotFound();
    }

    /** 公開開始時刻を過ぎたフォームは解決できる */
    public function test_resolve_includes_form_after_published_at(): void
    {
        Page::factory()->create([
            'slug' => 'live-form',
            'page_type' => 'form',
            'status' => ContentStatus::Published->value,
            'visibility' => Visibility::Public->value,
            'published_at' => now()->subMinute(),
            'form_parts' => [
                [
                    'fieldKey' => 'email',
                    'partType' => 'input_email',
                    'label' => 'メール',
                    'required' => true,
                ],
            ],
        ]);

        $this->getJson('/api/public/resolve/live-form')
            ->assertOk()
            ->assertJsonPath('kind', 'form')
            ->assertJsonPath('data.slug', 'live-form');
    }

    /** 未知TOPモードは sections へフォールバックする */
    public function test_top_unknown_mode_falls_back_to_sections(): void
    {
        Setting::updateOrCreate(
            ['key' => 'top_page_display'],
            ['value' => 'unknown', 'public_visible' => true],
        );

        $this->getJson('/api/public/top')
            ->assertOk()
            ->assertJsonPath('mode', 'sections');
    }

    /** 会員限定記事は guest の TOP 記事セクションに出ない */
    public function test_top_articles_section_hides_member_only_from_guest(): void
    {
        Setting::updateOrCreate(
            ['key' => 'top_sections'],
            [
                'value' => json_encode([
                    ['id' => 'news-1', 'type' => 'articles'],
                ], JSON_THROW_ON_ERROR),
                'public_visible' => true,
            ],
        );
        Article::factory()->create(['visibility' => Visibility::Member->value]);

        $this->getJson('/api/public/top')
            ->assertOk()
            ->assertJsonPath('mode', 'sections')
            ->assertJsonCount(0, 'sections.0.articles.data');
    }

    /** articles hubはLaravel標準のpage queryを維持する */
    public function test_resolve_articles_hub_keeps_page_query_contract(): void
    {
        Page::factory()->create([
            'slug' => 'news',
            'page_type' => 'articles',
            'visibility' => Visibility::Public,
        ]);
        Article::factory()->count(21)->create(['visibility' => Visibility::Public]);

        $this->getJson('/api/public/resolve/news?page=2')
            ->assertOk()
            ->assertJsonPath('data.articles.currentPage', 2)
            ->assertJsonCount(1, 'data.articles.data');
    }

    /** resolveとTOPはそれぞれ1回の設定snapshotだけを読む */
    public function test_resolve_and_top_read_settings_once_each(): void
    {
        Page::factory()->create([
            'slug' => 'about',
            'page_type' => 'normal',
            'visibility' => Visibility::Public,
        ]);

        self::assertSame(2, $this->settingsQueryCount(
            fn () => $this->getJson('/api/public/resolve/about')->assertOk(),
        ));
        self::assertSame(2, $this->settingsQueryCount(
            fn () => $this->getJson('/api/public/top')->assertOk(),
        ));
    }

    /**
     * @param callable(): mixed $callback 実行処理
     */
    private function settingsQueryCount(callable $callback): int
    {
        DB::flushQueryLog();
        DB::enableQueryLog();
        $callback();
        $queries = DB::getQueryLog();
        DB::disableQueryLog();

        return count(array_filter(
            $queries,
            static fn (array $query): bool => str_contains($query['query'], 'settings'),
        ));
    }
}
