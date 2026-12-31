<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Domain\Article\Actions\FindPublishedArticleBySlugAction;
use App\Domain\Article\Actions\PaginateAdminArticlesAction;
use App\Domain\Article\Actions\PaginatePublicArticlesAction;
use App\Domain\Article\Dto\PublicArticleViewer;
use App\Domain\Article\Exceptions\ArticleNotFound;
use App\Domain\Article\Services\ArticleReadService;
use App\Domain\Content\Dto\AdminContentListCriteria;
use App\Enums\ContentStatus;
use App\Enums\Visibility;
use App\Models\Article;
use Illuminate\Contracts\Container\BindingResolutionException;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/** 記事読み取り Action */
class ArticleReadActionsTest extends TestCase
{
    use RefreshDatabase;

    /** 公開一覧は会員限定をゲスト向けに除外する
     *
     * @throws BindingResolutionException コンテナ解決が失敗した場合.
     */
    public function test_public_paginate_excludes_member_only_for_guest(): void
    {
        $public = Article::factory()->create([
            'slug' => 'public-one',
            'visibility' => Visibility::Public->value,
        ]);
        Article::factory()->create([
            'slug' => 'member-only',
            'visibility' => Visibility::Member->value,
        ]);

        $paginator = $this->app->make(PaginatePublicArticlesAction::class)
            ->execute(new PublicArticleViewer(false));
        $slugs = collect($paginator->items())->pluck('slug')->all();

        $this->assertSame(['public-one'], $slugs);
        $this->assertSame($public->id, $paginator->items()[0]->id);
    }

    /** 会員向け一覧では member 記事も含める */
    public function test_public_paginate_includes_member_only_when_requested(): void
    {
        Article::factory()->create(['slug' => 'public-one', 'visibility' => Visibility::Public->value]);
        Article::factory()->create(['slug' => 'member-only', 'visibility' => Visibility::Member->value]);

        $slugs = collect(
            $this->app->make(PaginatePublicArticlesAction::class)
                ->execute(new PublicArticleViewer(true))
                ->items(),
        )->pluck('slug')->sort()->values()->all();

        $this->assertSame(['member-only', 'public-one'], $slugs);
    }

    /** slug 検索は公開済みのみ返す
     *
     * @throws BindingResolutionException コンテナ解決が失敗した場合.
     */
    public function test_find_published_by_slug_ignores_draft(): void
    {
        Article::factory()->create([
            'slug' => 'draft-post',
            'status' => ContentStatus::Draft->value,
            'published_at' => null,
        ]);
        $published = Article::factory()->create(['slug' => 'live-post']);

        $action = $this->app->make(FindPublishedArticleBySlugAction::class);
        $found = $action->execute('live-post', new PublicArticleViewer(false));

        $this->assertSame($published->id, $found->id);

        $this->expectException(ArticleNotFound::class);
        $action->execute('draft-post', new PublicArticleViewer(false));
    }

    /** 最近更新順に limit 件取得する */
    public function test_list_recent_orders_by_updated_at(): void
    {
        $older = Article::factory()->create(['title' => 'Older', 'updated_at' => now()->subDay()]);
        $newer = Article::factory()->create(['title' => 'Newer', 'updated_at' => now()]);

        $items = $this->app->make(ArticleReadService::class)->listRecent(1);

        $this->assertCount(1, $items);
        $this->assertSame($newer->id, $items->first()?->id);
        $this->assertNotSame($older->id, $items->first()?->id);
    }

    /** 管理一覧は更新日時の新しい順
     * @throws BindingResolutionException コンテナ解決が失敗した場合.
     */
    public function test_admin_paginate_orders_by_updated_at_desc(): void
    {
        $older = Article::factory()->create(['updated_at' => now()->subDay()]);
        $newer = Article::factory()->create(['updated_at' => now()]);

        $ids = collect(
            $this->app->
            make(PaginateAdminArticlesAction::class)
                ->execute(new AdminContentListCriteria(null, null, null, null))
                ->items(),
        )->pluck('id')->all();

        $this->assertSame([$newer->id, $older->id], $ids);
    }

    /** 管理一覧は status で絞り込む
     *
     * @throws BindingResolutionException コンテナ解決が失敗した場合.
     */
    public function test_admin_paginate_filters_by_status(): void
    {
        $draft = Article::factory()->create(['status' => ContentStatus::Draft->value]);
        Article::factory()->create(['status' => ContentStatus::Published->value]);

        $ids = collect(
            $this->app->make(PaginateAdminArticlesAction::class)
                ->execute(new AdminContentListCriteria(null, ContentStatus::Draft, null, null))
                ->items(),
        )->pluck('id')->all();

        $this->assertSame([$draft->id], $ids);
    }

    /** 管理一覧は title / slug の q で絞り込む
     *
     * @throws BindingResolutionException コンテナ解決が失敗した場合.
     */
    public function test_admin_paginate_filters_by_q(): void
    {
        $match = Article::factory()->create(['title' => 'Hello World', 'slug' => 'other']);
        Article::factory()->create(['title' => 'Unrelated', 'slug' => 'x']);

        $ids = collect(
            $this->app->make(PaginateAdminArticlesAction::class)
                ->execute(new AdminContentListCriteria('hello', null, null, null))
                ->items(),
        )->pluck('id')->all();

        $this->assertSame([$match->id], $ids);
    }
}
