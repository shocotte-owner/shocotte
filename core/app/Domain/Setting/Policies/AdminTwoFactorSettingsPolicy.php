<?php

declare(strict_types=1);

namespace App\Domain\Setting\Policies;

use App\Contracts\AuthorizationGate;
use App\Enums\Ability;
use App\Models\User;
use Illuminate\Auth\Access\AuthorizationException;

/** サイト全体の二段階認証設定を変更できる操作者を制限する */
final readonly class AdminTwoFactorSettingsPolicy
{
    /**
     * @param AuthorizationGate $gate 設定管理の認可
     */
    public function __construct(private AuthorizationGate $gate) {}

    /**
     * 設定管理権限を持つスーパーユーザだけを許可する
     *
     * @param User $actor 操作者
     *
     * @throws AuthorizationException 操作者に変更権限がない場合
     */
    public function assertAllowed(User $actor): void
    {
        if (! $actor->isSuperuser() || ! $this->gate->can($actor, Ability::SettingsManage->value)) {
            throw new AuthorizationException;
        }
    }
}
