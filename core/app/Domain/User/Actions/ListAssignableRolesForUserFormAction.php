<?php

declare(strict_types=1);

namespace App\Domain\User\Actions;

use App\Domain\User\Services\AssignableRoleListService;
use App\Models\Role;
use Illuminate\Support\Collection;

/** ユーザー作成・編集フォーム向けロール候補一覧 */
final readonly class ListAssignableRolesForUserFormAction
{
    /**
     * @param  AssignableRoleListService $assignableRoleList 候補一覧
     */
    public function __construct(
        private AssignableRoleListService $assignableRoleList,
    ) {}

    /**
     * @param  boolean $includeCustomer True のとき会員ロールも含める
     * @return Collection<int, Role>
     */
    public function execute(bool $includeCustomer = false): Collection
    {
        return $this->assignableRoleList->list($includeCustomer);
    }
}
