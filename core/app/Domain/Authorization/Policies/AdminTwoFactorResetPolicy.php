<?php

declare(strict_types=1);

namespace App\Domain\Authorization\Policies;

use App\Contracts\AuthorizationGate;
use App\Enums\Ability;
use App\Models\User;
use Illuminate\Auth\Access\AuthorizationException;

/** 他の管理ユーザーの認証情報をリセットできる操作者と対象 */
final readonly class AdminTwoFactorResetPolicy
{
    /**
     * @param AuthorizationGate $gate ユーザー更新の認可
     */
    public function __construct(private AuthorizationGate $gate) {}

    /**
     * @param User $actor  操作者
     * @param User $target 対象
     */
    public function allows(User $actor, User $target): bool
    {
        return $actor->isSuperuser() && ! $actor->trashed() && ! $actor->isLoginDisabled()
            && $this->gate->can($actor, Ability::UsersUpdate->value)
            && $actor->id !== $target->id && ! $target->isSuperuser() && ! $target->trashed()
            && $target->assignedRoleSlug() !== null && ! $target->isCustomer();
    }

    /**
     * @param User $actor  操作者
     * @param User $target 対象
     *
     * @throws AuthorizationException 権限または対象が不適切な場合
     */
    public function assertAllowed(User $actor, User $target): void
    {
        if (! $this->allows($actor, $target)) {
            throw new AuthorizationException;
        }
    }
}
