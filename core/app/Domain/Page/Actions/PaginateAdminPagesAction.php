<?php

declare(strict_types=1);

namespace App\Domain\Page\Actions;

use App\Domain\Content\Dto\AdminContentListCriteria;
use App\Domain\Page\Dto\AdminPageResult;
use App\Domain\Page\Services\PageReadService;
use Illuminate\Pagination\LengthAwarePaginator;

/** 管理画面固定ページ一覧 */
final readonly class PaginateAdminPagesAction
{
    /**
     * @param  PageReadService $pageRead ページ検索
     */
    public function __construct(private PageReadService $pageRead) {}

    /**
     * @param  AdminContentListCriteria $criteria 一覧絞込
     * @param  integer|null             $perPage  ページあたり件数
     * @return LengthAwarePaginator<int, AdminPageResult>
     */
    public function execute(
        AdminContentListCriteria $criteria,
        ?int $perPage = null,
    ): LengthAwarePaginator {
        return $this->pageRead->paginateAdmin($criteria, $perPage);
    }
}
