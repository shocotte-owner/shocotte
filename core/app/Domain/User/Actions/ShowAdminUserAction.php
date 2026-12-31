<?php

declare(strict_types=1);

namespace App\Domain\User\Actions;

use App\Domain\User\Services\UserReadService;
use App\Models\User;

/** 管理画面ユーザー 1 件（Resource 用に assignedRole を載せる） */
final readonly class ShowAdminUserAction
{
    /**
     * @param  UserReadService $userRead 読取
     */
    public function __construct(
        private UserReadService $userRead,
    ) {}

    /**
     * @param  User $user 対象
     */
    public function execute(User $user): User
    {
        return $this->userRead->withAssignedRole($user);
    }
}
