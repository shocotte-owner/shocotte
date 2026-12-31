<?php

declare(strict_types=1);

namespace App\Domain\ActivityLog\Actions;

use App\Domain\ActivityLog\Dto\ActivityLogReadResult;
use App\Domain\ActivityLog\Dto\AdminActivityListCriteria;
use App\Domain\ActivityLog\Services\ActivityLogReadService;
use Illuminate\Pagination\LengthAwarePaginator;

/** 管理画面操作履歴一覧 */
final readonly class PaginateAdminActivityLogsAction
{
    /**
     * @param  ActivityLogReadService $activityLogRead 操作履歴読み取り
     */
    public function __construct(private ActivityLogReadService $activityLogRead) {}

    /**
     * @param  AdminActivityListCriteria $criteria 一覧絞込・ソート
     * @param  integer|null              $perPage  ページあたり件数
     * @return LengthAwarePaginator<int, ActivityLogReadResult>
     */
    public function execute(
        AdminActivityListCriteria $criteria,
        ?int $perPage = null,
    ): LengthAwarePaginator {
        return $this->activityLogRead->paginateAdmin($criteria, $perPage);
    }
}
