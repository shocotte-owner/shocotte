<?php

declare(strict_types=1);

namespace App\Domain\User\Actions;

use App\Domain\User\Dto\AdminUserListCriteria;
use App\Domain\User\Services\UserReadService;
use App\Models\User;
use Illuminate\Pagination\LengthAwarePaginator;

/** 管理画面ユーザー一覧（backend / customers） */
final readonly class PaginateAdminUsersAction
{
    /**
     * @param  UserReadService $userRead ユーザー検索
     */
    public function __construct(private UserReadService $userRead) {}

    /**
     * 管理ユーザー（admin / editor）一覧
     *
     * @param  AdminUserListCriteria $criteria       一覧絞込・ソート
     * @param  boolean               $includeDeleted Soft delete 済みを含めるか
     * @param  integer|null          $perPage        ページあたり件数
     * @return LengthAwarePaginator<int, User>
     */
    public function paginateBackend(
        AdminUserListCriteria $criteria,
        bool $includeDeleted,
        ?int $perPage = null,
    ): LengthAwarePaginator {
        return $this->userRead->paginateBackend($criteria, $includeDeleted, $perPage);
    }

    /**
     * 会員（customer）一覧
     *
     * @param  AdminUserListCriteria $criteria       一覧絞込・ソート
     * @param  boolean               $includeDeleted Soft delete 済みを含めるか
     * @param  integer|null          $perPage        ページあたり件数
     * @return LengthAwarePaginator<int, User>
     */
    public function paginateCustomers(
        AdminUserListCriteria $criteria,
        bool $includeDeleted,
        ?int $perPage = null,
    ): LengthAwarePaginator {
        return $this->userRead->paginateCustomers($criteria, $includeDeleted, $perPage);
    }
}
