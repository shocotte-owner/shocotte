<?php

declare(strict_types=1);

namespace App\Domain\User\Services;

use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;

/**
 * users.role（slug）から users.role_id を埋める
 */
final class SyncUserRoleIdsFromRoleSlugs
{
    /**
     * slug が一致する roles.id を role_id に書き込む
     *
     * @return integer 更新行数
     */
    public function sync(): int
    {
        /** @var Collection<string, int|string> $roleIdsBySlug */
        $roleIdsBySlug = DB::table('roles')->pluck('id', 'slug');
        $updated = 0;

        $rows = DB::table('users')
            ->whereNull('role_id')
            ->whereNotNull('role')
            ->select(['id', 'role'])
            ->get();

        foreach ($rows as $row) {
            $slug = (string) $row->role;
            if (! $roleIdsBySlug->has($slug)) {
                continue;
            }

            $roleId = (int) $roleIdsBySlug->get($slug);
            DB::table('users')->where('id', $row->id)->update(['role_id' => $roleId]);
            $updated++;
        }

        return $updated;
    }
}
