<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Enums\ContentStatus;
use App\Models\Article;
use App\Models\Page;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

/** 管理画面記事・固定ページ一覧の filter 契約 */
class AdminContentListFilterTest extends TestCase
{
    use RefreshDatabase;

    /** {@inheritDoc} */
    protected function setUp(): void
    {
        parent::setUp();
        Sanctum::actingAs(User::factory()->editor()->create());
    }

    /** 記事一覧は status=draft で下書きのみ返す */
    public function test_articles_index_filters_by_status(): void
    {
        $draft = Article::factory()->create(['status' => ContentStatus::Draft->value]);
        Article::factory()->create(['status' => ContentStatus::Published->value]);

        $response = $this->getJson('/api/admin/articles?status=draft')->assertOk();
        $ids = collect($response->json('data'))->pluck('id')->all();

        $this->assertSame([$draft->id], $ids);
    }

    /** 記事一覧は q で title / slug を部分一致検索する */
    public function test_articles_index_filters_by_q(): void
    {
        $match = Article::factory()->create(['title' => 'Target Post', 'slug' => 'other']);
        Article::factory()->create(['title' => 'Other', 'slug' => 'x']);

        $response = $this->getJson('/api/admin/articles?q=target')->assertOk();
        $ids = collect($response->json('data'))->pluck('id')->all();

        $this->assertSame([$match->id], $ids);
    }

    /** 記事一覧は sort / dir で並び替える */
    public function test_articles_index_sorts_by_title_asc(): void
    {
        $alpha = Article::factory()->create(['title' => 'Alpha Post']);
        $zulu = Article::factory()->create(['title' => 'Zulu Post']);

        $response = $this->getJson('/api/admin/articles?sort=title&dir=asc')->assertOk();
        $ids = collect($response->json('data'))->pluck('id')->all();

        $alphaPos = array_search($alpha->id, $ids, true);
        $zuluPos = array_search($zulu->id, $ids, true);

        $this->assertNotFalse($alphaPos);
        $this->assertNotFalse($zuluPos);
        $this->assertLessThan($zuluPos, $alphaPos);
    }

    /** 固定ページ一覧は status=draft で下書きのみ返す */
    public function test_pages_index_filters_by_status(): void
    {
        $draft = Page::factory()->create(['status' => ContentStatus::Draft->value]);
        Page::factory()->create(['status' => ContentStatus::Published->value]);

        $response = $this->getJson('/api/admin/pages?status=draft')->assertOk();
        $ids = collect($response->json('data'))->pluck('id')->all();

        $this->assertSame([$draft->id], $ids);
    }

    /** 固定ページ一覧は q で title / slug を部分一致検索する */
    public function test_pages_index_filters_by_q(): void
    {
        $match = Page::factory()->create(['title' => 'Company', 'slug' => 'misc']);
        Page::factory()->create(['title' => 'Other', 'slug' => 'x']);

        $response = $this->getJson('/api/admin/pages?q=company')->assertOk();
        $ids = collect($response->json('data'))->pluck('id')->all();

        $this->assertSame([$match->id], $ids);
    }

    /** 固定ページ一覧は sort / dir で並び替える */
    public function test_pages_index_sorts_by_title_desc(): void
    {
        $alpha = Page::factory()->create(['title' => 'Alpha Page']);
        $zulu = Page::factory()->create(['title' => 'Zulu Page']);

        $response = $this->getJson('/api/admin/pages?sort=title&dir=desc')->assertOk();
        $ids = collect($response->json('data'))->pluck('id')->all();

        $alphaPos = array_search($alpha->id, $ids, true);
        $zuluPos = array_search($zulu->id, $ids, true);

        $this->assertNotFalse($alphaPos);
        $this->assertNotFalse($zuluPos);
        $this->assertLessThan($alphaPos, $zuluPos);
    }

    /** 固定ページ一覧は sort=pageType で並び替える */
    public function test_pages_index_sorts_by_page_type_camel(): void
    {
        $form = Page::factory()->create(['page_type' => 'form', 'title' => 'Form Page']);
        $normal = Page::factory()->create(['page_type' => 'normal', 'title' => 'Normal Page']);

        $response = $this->getJson('/api/admin/pages?sort=pageType&dir=asc')->assertOk();
        $ids = collect($response->json('data'))->pluck('id')->all();

        $formPos = array_search($form->id, $ids, true);
        $normalPos = array_search($normal->id, $ids, true);

        $this->assertNotFalse($formPos);
        $this->assertNotFalse($normalPos);
        $this->assertLessThan($normalPos, $formPos);
    }

    /** 固定ページ一覧は ID で新しい順／古い順に並び替える */
    public function test_pages_index_sorts_by_id(): void
    {
        $older = Page::factory()->create();
        $newer = Page::factory()->create();

        $newestIds = collect(
            $this->getJson('/api/admin/pages?sort=id&dir=desc')
                ->assertOk()
                ->json('data'),
        )->pluck('id')->all();
        $oldestIds = collect(
            $this->getJson('/api/admin/pages?sort=id&dir=asc')
                ->assertOk()
                ->json('data'),
        )->pluck('id')->all();

        $this->assertSame([$newer->id, $older->id], $newestIds);
        $this->assertSame([$older->id, $newer->id], $oldestIds);
    }

    /** 固定ページ一覧は snake の sort を既定順（ID 昇順）へ落とす */
    public function test_pages_index_ignores_snake_sort(): void
    {
        $olderForm = Page::factory()->create(['page_type' => 'form']);
        $newerNormal = Page::factory()->create(['page_type' => 'normal']);

        $response = $this->getJson('/api/admin/pages?sort=page_type&dir=asc')->assertOk();
        $ids = collect($response->json('data'))->pluck('id')->all();

        $this->assertSame([$olderForm->id, $newerNormal->id], $ids);
    }

    /** 記事一覧は perPage で 1 ページあたり件数を変更する */
    public function test_articles_index_respects_per_page(): void
    {
        Article::factory()->count(25)->create();

        $response = $this->getJson('/api/admin/articles?perPage=10')->assertOk();

        $this->assertCount(10, $response->json('data'));
        $this->assertSame(25, $response->json('total'));
    }

    /** 不正 status は絞り込まず、下書き・公開の両方が残る（I4） */
    public function test_articles_index_ignores_invalid_status(): void
    {
        $draft = Article::factory()->create(['status' => ContentStatus::Draft->value]);
        $published = Article::factory()->create(['status' => ContentStatus::Published->value]);

        $response = $this->getJson('/api/admin/articles?status=nope')->assertOk();
        $ids = collect($response->json('data'))->pluck('id')->all();

        $this->assertContains($draft->id, $ids);
        $this->assertContains($published->id, $ids);
        $this->assertCount(2, $ids);
    }

    /** 不正 sort はデフォルト順（新しい updated_at 優先）にフォールバックする（I4） */
    public function test_articles_index_ignores_invalid_sort(): void
    {
        $older = Article::factory()->create(['updated_at' => now()->subDay()]);
        $newer = Article::factory()->create(['updated_at' => now()]);

        $response = $this->getJson('/api/admin/articles?sort=bad')->assertOk();
        $ids = collect($response->json('data'))->pluck('id')->all();

        $this->assertSame([$newer->id, $older->id], $ids);
    }
}
