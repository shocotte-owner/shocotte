<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Domain\Content\Dto\AdminContentListCriteria;
use App\Domain\FormBuilder\Services\PublicFormDefinitionService;
use App\Domain\Page\Actions\FindPublishedNormalPageBySlugAction;
use App\Domain\Page\Actions\PaginateAdminPagesAction;
use App\Domain\Page\Dto\PublicPageViewer;
use App\Domain\Page\Exceptions\PageNotFound;
use App\Domain\Page\Services\PageReadService;
use App\Enums\ContentStatus;
use App\Models\Page;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/** 固定ページ読み取り Action */
class PageReadActionsTest extends TestCase
{
    use RefreshDatabase;

    /** normal ページのみ slug 検索する */
    public function test_find_normal_page_by_slug(): void
    {
        Page::factory()->create([
            'slug' => 'contact-form',
            'page_type' => 'form',
            'status' => ContentStatus::Published->value,
        ]);
        $normal = Page::factory()->create([
            'slug' => 'about',
            'page_type' => 'normal',
            'status' => ContentStatus::Published->value,
        ]);

        $action = $this->app->make(FindPublishedNormalPageBySlugAction::class);
        $found = $action->execute('about', new PublicPageViewer(false));

        $this->assertSame($normal->id, $found->id);

        $this->expectException(PageNotFound::class);
        $action->execute('contact-form', new PublicPageViewer(false));
    }

    /** form ページを slug 検索する */
    public function test_find_form_page_by_slug(): void
    {
        Page::factory()->create(['slug' => 'about', 'page_type' => 'normal']);
        $form = Page::factory()->create([
            'slug' => 'contact-form',
            'page_type' => 'form',
            'status' => ContentStatus::Published->value,
        ]);

        $found = $this->app->make(PublicFormDefinitionService::class)
            ->findVisiblePage('contact-form', new PublicPageViewer(false));

        $this->assertSame($form->id, $found->id);
    }

    /** 下書きページは公開検索に含めない */
    public function test_find_normal_page_ignores_draft(): void
    {
        Page::factory()->create([
            'slug' => 'draft-page',
            'page_type' => 'normal',
            'status' => ContentStatus::Draft->value,
            'published_at' => null,
        ]);

        $this->expectException(PageNotFound::class);
        $this->app->make(FindPublishedNormalPageBySlugAction::class)
            ->execute('draft-page', new PublicPageViewer(false));
    }

    /** 最近更新順に limit 件取得する */
    public function test_list_recent_orders_by_updated_at(): void
    {
        Page::factory()->create(['updated_at' => now()->subDay()]);
        $newer = Page::factory()->create(['updated_at' => now()]);

        $items = $this->app->make(PageReadService::class)->listRecent(1);

        $this->assertCount(1, $items);
        $this->assertSame($newer->id, $items->first()?->id);
    }

    /** 管理一覧の既定順は ID 昇順 */
    public function test_admin_paginate_orders_by_id_asc(): void
    {
        $older = Page::factory()->create();
        $newer = Page::factory()->create();

        $ids = collect(
            $this->app->make(PaginateAdminPagesAction::class)
                ->execute(new AdminContentListCriteria(null, null, null, null))
                ->items(),
        )->pluck('page.id')->all();

        $this->assertSame([$older->id, $newer->id], $ids);
    }

    /** 管理一覧は status で絞り込む */
    public function test_admin_paginate_filters_by_status(): void
    {
        $draft = Page::factory()->create(['status' => ContentStatus::Draft->value]);
        Page::factory()->create(['status' => ContentStatus::Published->value]);

        $ids = collect(
            $this->app->make(PaginateAdminPagesAction::class)
                ->execute(new AdminContentListCriteria(null, ContentStatus::Draft, null, null))
                ->items(),
        )->pluck('page.id')->all();

        $this->assertSame([$draft->id], $ids);
    }

    /** 管理一覧は title / slug の q で絞り込む */
    public function test_admin_paginate_filters_by_q(): void
    {
        $match = Page::factory()->create(['title' => 'About Us', 'slug' => 'misc']);
        Page::factory()->create(['title' => 'Other', 'slug' => 'x']);

        $ids = collect(
            $this->app->make(PaginateAdminPagesAction::class)
                ->execute(new AdminContentListCriteria('about', null, null, null))
                ->items(),
        )->pluck('page.id')->all();

        $this->assertSame([$match->id], $ids);
    }
}
