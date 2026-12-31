<?php

declare(strict_types=1);

namespace App\Domain\FormBuilder\Services;

use App\Domain\FormBuilder\Dto\AdminFormSubmissionListCriteria;
use App\Models\FormSubmission;
use App\Support\AdminListPerPage;
use App\Support\AdminListSort;
use Illuminate\Pagination\LengthAwarePaginator;

/**
 * フォーム受信の検索
 */
final class FormSubmissionReadService
{
    /** @var list<string> */
    private const array SORTABLE_COLUMNS = [
        'id',
        'created_at',
        'form_slug',
        'viewed_at',
    ];

    /**
     * 管理フォーム受信一覧を検索する
     *
     * @param  AdminFormSubmissionListCriteria $criteria 検索条件
     * @param  integer|null                    $perPage  ページあたり件数
     * @return LengthAwarePaginator<int, FormSubmission>
     */
    public function paginateAdmin(
        AdminFormSubmissionListCriteria $criteria,
        ?int $perPage = null,
    ): LengthAwarePaginator {
        $builder = FormSubmission::query();
        if ($criteria->formSlug !== null) {
            $builder->where('form_slug', $criteria->formSlug);
        }

        [$column, $dir] = $this->resolveOrder($criteria);

        return $builder
            ->orderBy($column, $dir)
            ->paginate(AdminListPerPage::normalize($perPage));
    }

    /**
     * 未読受信件数を返す
     */
    public function countUnread(): int
    {
        return FormSubmission::query()->whereNull('viewed_at')->count();
    }

    /**
     * 管理一覧の並び順を解決する
     *
     * @param  AdminFormSubmissionListCriteria $criteria 検索条件
     * @return array{0: string, 1: 'asc'|'desc'}
     */
    private function resolveOrder(AdminFormSubmissionListCriteria $criteria): array
    {
        return AdminListSort::resolve(
            $criteria->sort,
            $criteria->dir,
            self::SORTABLE_COLUMNS,
            'id',
            'asc',
        );
    }
}
