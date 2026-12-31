<?php

declare(strict_types=1);

namespace App\Domain\Article\Services;

use App\Domain\Content\Dto\AdminContentListCriteria;
use App\Domain\Content\Services\AdminContentListQueryService;
use App\Enums\Visibility;
use App\Models\Article;
use App\Support\AdminListPerPage;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Pagination\LengthAwarePaginator;
use Illuminate\Support\Collection;

/**
 * 記事の検索・取得
 */
final class ArticleReadService
{
    /** @var list<string> */
    private const array ADMIN_SORTABLE_COLUMNS = [
        'title',
        'status',
        'visibility',
        'updated_at',
    ];

    /**
     * @param  AdminContentListQueryService $adminListQuery 管理一覧条件
     */
    public function __construct(private readonly AdminContentListQueryService $adminListQuery) {}

    /**
     * 管理記事一覧を検索する
     *
     * @param  AdminContentListCriteria $criteria 検索条件
     * @param  integer|null             $perPage  ページあたり件数
     * @return LengthAwarePaginator<int, Article>
     */
    public function paginateAdmin(
        AdminContentListCriteria $criteria,
        ?int $perPage = null,
    ): LengthAwarePaginator {
        $builder = Article::query();
        $this->adminListQuery->apply($builder, $criteria, self::ADMIN_SORTABLE_COLUMNS);
        if ($criteria->sort === null) {
            $builder->reorder();
            ArticleDisplayOrder::applyToAdminQuery($builder);
        }

        return $builder
            ->with(['categories:id,name', 'tags:id,name'])
            ->paginate(
                AdminListPerPage::normalize($perPage),
                ['id', 'title', 'slug', 'status', 'visibility', 'published_at', 'updated_at'],
            );
    }

    /**
     * 管理画面詳細用に関連IDを先読みする
     *
     * @param  Article $article 対象記事
     */
    public function loadAdminDetail(Article $article): Article
    {
        return $article->load(['categories:id,name', 'tags:id,name']);
    }

    /**
     * 公開記事一覧を取得する
     *
     * @param  boolean      $includeMemberOnly 会員限定記事を含めるか
     * @param  integer|null $categoryId        カテゴリ絞り込み（記事一覧ハブ）
     * @param  integer|null $tagId             タグ絞り込み（記事一覧ハブ）
     * @param  integer|null $perPage           ページあたり件数（未指定は 20）
     * @return LengthAwarePaginator<int, Article>
     */
    public function paginatePublic(
        bool $includeMemberOnly,
        ?int $categoryId = null,
        ?int $tagId = null,
        ?int $perPage = null,
    ): LengthAwarePaginator {
        $builder = Article::query()
            ->published()
            ->when(
                ! $includeMemberOnly,
                fn (Builder $query) => $query->where('visibility', Visibility::Public->value),
            )
            ->when(
                $categoryId !== null,
                fn (Builder $query) => $query->whereHas(
                    'categories',
                    fn (Builder $categoryQuery) => $categoryQuery->whereKey($categoryId),
                ),
            )
            ->when(
                $tagId !== null,
                fn (Builder $query) => $query->whereHas(
                    'tags',
                    fn (Builder $tagQuery) => $tagQuery->whereKey($tagId),
                ),
            );
        ArticleDisplayOrder::applyToQuery($builder);

        return $builder
            ->with(['categories:id,name', 'tags:id,name'])
            ->paginate(
                $perPage ?? 20,
                ['id', 'title', 'slug', 'excerpt', 'visibility', 'published_at', 'sort_order'],
            );
    }

    /**
     * 表示順編集用の全 ID と revision
     *
     * @return array{orderedIds: list<int>, revision: string}
     */
    public function orderSnapshot(): array
    {
        $articles = Article::query()
            ->select(['id', 'sort_order', 'updated_at']);
        ArticleDisplayOrder::applyToAdminQuery($articles);
        $articles = $articles
            ->get();

        return [
            'orderedIds' => array_values(
                $articles
                    ->pluck('id')
                    ->map(static fn (mixed $id): int => (int) $id)
                    ->all(),
            ),
            'revision' => ArticleDisplayOrder::revision($articles),
        ];
    }

    /**
     * 指定 ID の記事を管理一覧と同じ行データで入力順に返す
     *
     * @param  list<int> $ids 記事 ID
     * @return Collection<int, Article>
     */
    public function orderItems(array $ids): Collection
    {
        $articles = Article::query()
            ->with(['categories:id,name', 'tags:id,name'])
            ->whereKey($ids)
            ->get([
                'id',
                'title',
                'slug',
                'status',
                'visibility',
                'published_at',
                'updated_at',
            ])
            ->keyBy('id');

        return collect($ids)
            ->map(static fn (int $id): ?Article => $articles->get($id))
            ->filter(static fn (?Article $article): bool => $article !== null)
            ->values();
    }

    /**
     * 公開済み記事をslugで取得する
     *
     * @param  string $slug 記事slug
     */
    public function findPublishedBySlug(string $slug): ?Article
    {
        return Article::query()
            ->published()
            ->where('slug', $slug)
            ->with(['categories:id,name', 'tags:id,name'])
            ->first();
    }

    /**
     * 最近更新された記事を取得する
     *
     * @param  integer $limit 取得件数
     * @return Collection<int, Article>
     */
    public function listRecent(int $limit): Collection
    {
        return Article::query()
            ->orderByDesc('updated_at')
            ->limit($limit)
            ->get(['id', 'title', 'slug', 'updated_at']);
    }

    /**
     * 公開sitemapへ掲載する記事slugを取得する
     *
     * @return list<string>
     */
    public function listPublicSitemapSlugs(): array
    {
        $slugs = Article::query()
            ->published()
            ->where('visibility', Visibility::Public->value)
            ->orderBy('slug')
            ->pluck('slug')
            ->map(static fn (mixed $slug): string => (string) $slug)
            ->all();

        return array_values($slugs);
    }
}
