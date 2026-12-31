<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Domain\Page\Enums\NotFoundPage;
use App\Domain\Page\Exceptions\NotFoundPageProtected;
use App\Domain\Page\Services\NotFoundPageRules;
use App\Enums\ContentStatus;
use App\Enums\Visibility;
use App\Models\Page;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Validation\ValidationException;
use Tests\TestCase;

/**
 * 404 専用 Page の通常 CRUD 保護
 */
class NotFoundPageRulesTest extends TestCase
{
    use RefreshDatabase;

    /** 予約 slug での作成を拒否する */
    public function test_assert_writable_rejects_reserved_slug(): void
    {
        $rules = app(NotFoundPageRules::class);

        $this->expectException(ValidationException::class);
        $rules->assertWritable(null, [
            'slug' => NotFoundPage::Slug,
            'page_type' => 'normal',
        ]);
    }

    /** page_type=not_found での作成を拒否する */
    public function test_assert_writable_rejects_not_found_page_type(): void
    {
        $rules = app(NotFoundPageRules::class);

        $this->expectException(ValidationException::class);
        $rules->assertWritable(null, [
            'slug' => 'other',
            'page_type' => NotFoundPage::PageType,
        ]);
    }

    /** 既存の 404 専用行の更新を拒否する */
    public function test_assert_writable_rejects_existing_not_found_page(): void
    {
        $page = Page::query()->create([
            'title' => ['ja' => '404'],
            'slug' => NotFoundPage::Slug,
            'page_type' => NotFoundPage::PageType,
            'status' => ContentStatus::Published,
            'visibility' => Visibility::Public,
        ]);
        $rules = app(NotFoundPageRules::class);

        $this->expectException(NotFoundPageProtected::class);
        $rules->assertWritable($page, ['title' => ['ja' => 'x']]);
    }

    /** 既存の 404 専用行の削除を拒否する */
    public function test_assert_deletable_rejects_not_found_page(): void
    {
        $page = Page::query()->create([
            'title' => ['ja' => '404'],
            'slug' => NotFoundPage::Slug,
            'page_type' => NotFoundPage::PageType,
            'status' => ContentStatus::Published,
            'visibility' => Visibility::Public,
        ]);
        $rules = app(NotFoundPageRules::class);

        $this->expectException(NotFoundPageProtected::class);
        $rules->assertDeletable($page);
    }
}
