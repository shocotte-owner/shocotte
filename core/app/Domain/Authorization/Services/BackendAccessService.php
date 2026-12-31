<?php

declare(strict_types=1);

namespace App\Domain\Authorization\Services;

use App\Models\User;

/**
 * 管理画面アクセス可否を判定する
 */
final class BackendAccessService
{
    /**
     * @param  User $user 対象ユーザー
     */
    public function allows(User $user): bool
    {
        return $user->canAccessBackend();
    }
}
