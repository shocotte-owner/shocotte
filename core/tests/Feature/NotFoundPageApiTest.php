<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Domain\Page\Enums\NotFoundPage;
use App\Models\Page;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

/**
 * 404 専用ページの管理・公開 API と pages 一覧からの除外
 */
class NotFoundPageApiTest extends TestCase
{
    use RefreshDatabase;

    /** 未登録の管理 GET は registered=false */
    public function test_admin_show_unregistered(): void
    {
        Sanctum::actingAs(User::factory()->admin()->create());

        $this->getJson('/api/admin/settings/not-found-page')
            ->assertOk()
            ->assertJsonPath('registered', false)
            ->assertJsonPath('title', null)
            ->assertJsonPath('body', null);
    }

    /** 保存で登録され、公開 API で取れる */
    public function test_admin_put_registers_and_public_show(): void
    {
        Sanctum::actingAs(User::factory()->admin()->create());

        $this->putJson('/api/admin/settings/not-found-page', [
            'title' => '専用404',
            'body' => '<p>本文</p>',
        ])
            ->assertOk()
            ->assertJsonPath('registered', true)
            ->assertJsonPath('title', '専用404');

        $this->assertDatabaseHas('pages', [
            'slug' => NotFoundPage::Slug,
            'page_type' => NotFoundPage::PageType,
        ]);

        $this->getJson('/api/public/not-found-page')
            ->assertOk()
            ->assertJsonPath('title', '専用404')
            ->assertJsonPath('body', '<p>本文</p>');
    }

    /** 削除で未登録に戻り、公開は 404 */
    public function test_admin_delete_clears_registration(): void
    {
        Sanctum::actingAs(User::factory()->admin()->create());

        $this->putJson('/api/admin/settings/not-found-page', [
            'title' => '専用404',
            'body' => '<p>x</p>',
        ])->assertOk();

        $this->deleteJson('/api/admin/settings/not-found-page')->assertNoContent();

        $this->assertDatabaseMissing('pages', [
            'slug' => NotFoundPage::Slug,
            'page_type' => NotFoundPage::PageType,
        ]);

        $this->getJson('/api/public/not-found-page')->assertNotFound();
    }

    /** 管理 pages 一覧に 404 専用行は出ない */
    public function test_admin_pages_index_excludes_not_found_page(): void
    {
        Sanctum::actingAs(User::factory()->admin()->create());

        $this->putJson('/api/admin/settings/not-found-page', [
            'title' => '専用404',
            'body' => '<p>x</p>',
        ])->assertOk();

        Page::factory()->create(['slug' => 'visible-page']);

        $slugs = collect($this->getJson('/api/admin/pages')->assertOk()->json('data'))
            ->pluck('slug')
            ->all();

        $this->assertContains('visible-page', $slugs);
        $this->assertNotContains(NotFoundPage::Slug, $slugs);
    }

    /** 通常 pages API から 404 専用行は削除できない */
    public function test_pages_api_cannot_destroy_not_found_page(): void
    {
        Sanctum::actingAs(User::factory()->admin()->create());

        $this->putJson('/api/admin/settings/not-found-page', [
            'title' => '専用404',
            'body' => '<p>x</p>',
        ])->assertOk();

        $page = Page::query()
            ->where('slug', NotFoundPage::Slug)
            ->where('page_type', NotFoundPage::PageType)
            ->firstOrFail();

        $this->deleteJson('/api/admin/pages/'.$page->id)->assertForbidden();
    }

    /** 予約 slug は通常作成できない */
    public function test_store_rejects_reserved_not_found_slug(): void
    {
        Sanctum::actingAs(User::factory()->admin()->create());

        $this->postJson('/api/admin/pages', [
            'title' => 'x',
            'slug' => NotFoundPage::Slug,
            'pageType' => 'normal',
            'status' => 'published',
            'visibility' => 'public',
        ])->assertUnprocessable();
    }

    /** page_type=not_found は通常 CRUD で作れない */
    public function test_store_rejects_not_found_page_type(): void
    {
        Sanctum::actingAs(User::factory()->admin()->create());

        $this->postJson('/api/admin/pages', [
            'title' => 'x',
            'slug' => 'something-else',
            'pageType' => NotFoundPage::PageType,
            'status' => 'published',
            'visibility' => 'public',
        ])->assertUnprocessable();
    }

    /** 空 title は 422 */
    public function test_put_requires_title(): void
    {
        Sanctum::actingAs(User::factory()->admin()->create());

        $this->putJson('/api/admin/settings/not-found-page', [
            'title' => '',
            'body' => '<p>x</p>',
        ])->assertUnprocessable();
    }

    /** 未認証は管理 API 不可 */
    public function test_admin_requires_auth(): void
    {
        $this->getJson('/api/admin/settings/not-found-page')->assertUnauthorized();
    }

    /** editor は settings.manage が無いため 403 */
    public function test_editor_cannot_manage_not_found_page(): void
    {
        Sanctum::actingAs(User::factory()->editor()->create());

        $this->getJson('/api/admin/settings/not-found-page')->assertForbidden();
    }

    /** 未登録の公開 API は 404 */
    public function test_public_show_unregistered_is_not_found(): void
    {
        $this->getJson('/api/public/not-found-page')->assertNotFound();
    }

    /** resolve では 404 専用 slug を公開コンテンツにしない */
    public function test_resolve_does_not_expose_not_found_slug(): void
    {
        Sanctum::actingAs(User::factory()->admin()->create());

        $this->putJson('/api/admin/settings/not-found-page', [
            'title' => '専用404',
            'body' => '<p>x</p>',
        ])->assertOk();

        $this->getJson('/api/public/resolve/'.NotFoundPage::Slug)->assertNotFound();
    }

    /** 見出しだけの保存も登録できる（body 任意） */
    public function test_put_allows_title_only(): void
    {
        Sanctum::actingAs(User::factory()->admin()->create());

        $this->putJson('/api/admin/settings/not-found-page', [
            'title' => '見出しだけ',
        ])
            ->assertOk()
            ->assertJsonPath('registered', true)
            ->assertJsonPath('title', '見出しだけ');
    }
}
