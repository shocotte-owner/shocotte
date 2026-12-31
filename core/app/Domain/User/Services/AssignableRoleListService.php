<?php

declare(strict_types=1);

namespace App\Domain\User\Services;

use App\Enums\RoleSlug;
use App\Models\Role;
use App\Support\Modules;
use Illuminate\Support\Collection;

/**
 * ユーザー作成・編集フォーム向けのロール候補一覧
 *
 * rbac 無効時は builtin（RoleSlug）のみ。有効時は会員以外の roles 行も含む
 */
final class AssignableRoleListService
{
    /**
     * @param  Modules $modules 有効モジュール判定
     */
    public function __construct(
        private Modules $modules,
    ) {}

    /**
     * 割当候補を返す
     *
     * @param  boolean $includeCustomer True のとき会員ロールも含める（作成フォーム用）
     * @return Collection<int, Role>
     */
    public function list(bool $includeCustomer = false): Collection
    {
        $query = Role::query()->orderBy('slug');

        if ($this->modules->enabled('rbac')) {
            if (! $includeCustomer) {
                $query->where('slug', '!=', RoleSlug::Customer->value);
            }
        } else {
            $slugs = $includeCustomer
                ? array_map(
                    static fn (RoleSlug $slug): string => $slug->value,
                    RoleSlug::cases(),
                )
                : [
                    RoleSlug::Admin->value,
                    RoleSlug::Editor->value,
                ];
            $query->whereIn('slug', $slugs);
        }

        return $query->get(['id', 'slug', 'name', 'can_access_backend', 'is_builtin']);
    }
}
