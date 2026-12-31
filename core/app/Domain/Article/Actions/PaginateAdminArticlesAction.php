<?php

declare(strict_types=1);

namespace App\Domain\Article\Actions;

use App\Domain\Article\Services\ArticleReadService;
use App\Domain\Content\Dto\AdminContentListCriteria;
use App\Models\Article;
use Illuminate\Pagination\LengthAwarePaginator;

/** 管理画面記事一覧 */
final readonly class PaginateAdminArticlesAction
{
    /**
     * @param  ArticleReadService $articleRead 記事検索
     */
    public function __construct(private ArticleReadService $articleRead) {}

    /**
     * @param  AdminContentListCriteria $criteria 一覧絞込
     * @param  integer|null             $perPage  ページあたり件数
     * @return LengthAwarePaginator<int, Article>
     */
    public function execute(
        AdminContentListCriteria $criteria,
        ?int $perPage = null,
    ): LengthAwarePaginator {
        return $this->articleRead->paginateAdmin($criteria, $perPage);
    }
}
