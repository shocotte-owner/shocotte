<?php

declare(strict_types=1);

namespace Tests\Support;

use App\Enums\RoleSlug;
use App\Models\Role;

/**
 * テストで roles.id を解決する（無いときは builtin を firstOrCreate）
 */
trait ResolvesRoleIds
{
    /**
     * @param  RoleSlug $slug 対象 slug
     */
    protected function roleId(RoleSlug $slug): int
    {
        $role = Role::query()->firstOrCreate(
            ['slug' => $slug->value],
            [
                'name' => $slug->label(),
                'can_access_backend' => $slug->canAccessBackend(),
                'is_builtin' => true,
            ],
        );

        return (int) $role->id;
    }
}
