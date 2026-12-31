<?php

declare(strict_types=1);

namespace App\Domain\FormBuilder\Actions;

use App\Domain\FormBuilder\Dto\AdminFormSubmissionListCriteria;
use App\Domain\FormBuilder\Services\FormSubmissionReadService;
use App\Models\FormSubmission;
use Illuminate\Pagination\LengthAwarePaginator;

/** 管理画面フォーム受信一覧 */
final readonly class PaginateAdminFormSubmissionsAction
{
    /**
     * @param  FormSubmissionReadService $read 受信検索
     */
    public function __construct(private FormSubmissionReadService $read) {}

    /**
     * @param  AdminFormSubmissionListCriteria $criteria 一覧絞込・ソート
     * @param  integer|null                    $perPage  ページあたり件数
     * @return LengthAwarePaginator<int, FormSubmission>
     */
    public function execute(
        AdminFormSubmissionListCriteria $criteria,
        ?int $perPage = null,
    ): LengthAwarePaginator {
        return $this->read->paginateAdmin($criteria, $perPage);
    }
}
