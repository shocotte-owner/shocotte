<?php

declare(strict_types=1);

namespace App\Domain\Page\Services;

use App\Domain\Content\Dto\AdminContentListCriteria;
use App\Domain\Content\Services\AdminContentListQueryService;
use App\Domain\FormBuilder\Services\AdminPageResultBuilder;
use App\Domain\Locale\Services\TranslatableContentService;
use App\Domain\Page\Dto\AdminPageResult;
use App\Domain\Page\Enums\NotFoundPage;
use App\Enums\Visibility;
use App\Models\Page;
use App\Support\AdminListPerPage;
use Illuminate\Pagination\LengthAwarePaginator;
use Illuminate\Support\Collection;

/**
 * 固定ページの検索・取得
 */
final class PageReadService
{
    /** @var list<string> */
    private const array ADMIN_SORTABLE_COLUMNS = [
        'id',
        'title',
        'page_type',
        'status',
        'visibility',
    ];

    /**
     * @param AdminPageResultBuilder       $adminPageResult     管理固定ページ Result 組み立て
     * @param AdminContentListQueryService $adminListQuery      管理一覧条件
     * @param TranslatableContentService   $translatableContent Translatable 解決
     */
    public function __construct(
        private readonly AdminPageResultBuilder $adminPageResult,
        private readonly AdminContentListQueryService $adminListQuery,
        private readonly TranslatableContentService $translatableContent,
    ) {}

    /**
     * 管理固定ページ一覧を検索する
     *
     * @param  AdminContentListCriteria $criteria 検索条件
     * @param  integer|null             $perPage  ページあたり件数
     * @return LengthAwarePaginator<int, AdminPageResult>
     */
    public function paginateAdmin(
        AdminContentListCriteria $criteria,
        ?int $perPage = null,
    ): LengthAwarePaginator {
        $builder = Page::query()
            ->where('page_type', '!=', NotFoundPage::PageType);
        $this->adminListQuery->apply(
            $builder,
            $criteria,
            self::ADMIN_SORTABLE_COLUMNS,
            'id',
            'asc',
        );

        $pages = $builder
            ->paginate(
                AdminListPerPage::normalize($perPage),
                ['id', 'title', 'slug', 'page_type', 'status', 'visibility', 'published_at', 'updated_at'],
            );

        return $pages->through(
            fn (Page $page): AdminPageResult => $this->adminPageResult->build($page),
        );
    }

    /**
     * 管理詳細用ページを返す
     *
     * @param  Page $page 対象ページ
     */
    public function loadAdminDetail(Page $page): AdminPageResult
    {
        return $this->adminPageResult->build($page);
    }

    /**
     * 公開済みページを種類とslugで取得する
     *
     * @param  string $pageType ページ種類
     * @param  string $slug     ページslug
     */
    public function findPublishedByTypeAndSlug(string $pageType, string $slug): ?Page
    {
        return Page::query()
            ->with('heroMedia')
            ->published()
            ->where('page_type', $pageType)
            ->where('slug', $slug)
            ->first();
    }

    /**
     * 公開済みページを slug で取得する（種類は問わない）
     *
     * @param string $slug ページslug
     */
    public function findPublishedBySlug(string $slug): ?Page
    {
        return Page::query()
            ->with('heroMedia')
            ->published()
            ->where('slug', $slug)
            ->first();
    }

    /**
     * 最近更新された固定ページを取得する
     *
     * @param  integer $limit 取得件数
     * @return Collection<int, Page>
     */
    public function listRecent(int $limit): Collection
    {
        return Page::query()
            ->orderByDesc('updated_at')
            ->limit($limit)
            ->get(['id', 'title', 'slug', 'updated_at']);
    }

    /**
     * 公開sitemapへ掲載するページslugを取得する
     *
     * @param  list<string> $pageTypes ページ種類
     * @return list<string>
     */
    public function listPublicSitemapSlugs(array $pageTypes): array
    {
        $slugs = Page::query()
            ->published()
            ->where('visibility', Visibility::Public->value)
            ->whereIn('page_type', $pageTypes)
            ->orderBy('slug')
            ->pluck('slug')
            ->map(static fn (mixed $slug): string => (string) $slug)
            ->all();

        return array_values($slugs);
    }

    /**
     * 管理フォーム絞り込み用選択肢を取得する
     *
     * @return Collection<int, array{slug: string, title: string}>
     */
    public function listAdminFormSlugOptions(): Collection
    {
        return Page::query()
            ->where('page_type', 'form')
            ->orderBy('slug')
            ->get(['slug', 'title'])
            ->map(fn (Page $page): array => [
                'slug' => $page->slug,
                'title' => $this->translatableContent->resolvePrimaryString($page->title) ?? '',
            ])
            ->sortBy('title', SORT_NATURAL | SORT_FLAG_CASE)
            ->values();
    }
}
