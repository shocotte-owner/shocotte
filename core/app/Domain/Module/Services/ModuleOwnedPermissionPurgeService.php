<?php

declare(strict_types=1);

namespace App\Domain\Module\Services;

use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * モジュール uninstall 時に `{key}.*` 権限行と pivot を削除する
 */
final class ModuleOwnedPermissionPurgeService
{
    /**
     * モジュールが所有する権限 slug（`{key}.` 接頭）を permissions から消す
     *
     * @param string $key モジュールキー
     */
    public function purgeForModule(string $key): void
    {
        if (! Schema::hasTable('permissions')) {
            return;
        }

        $prefix = $key.'.';
        $permissionIds = DB::table('permissions')
            ->where('slug', 'like', $prefix.'%')
            ->pluck('id')
            ->all();

        if ($permissionIds === []) {
            return;
        }

        if (Schema::hasTable('permission_role')) {
            DB::table('permission_role')
                ->whereIn('permission_id', $permissionIds)
                ->delete();
        }

        DB::table('permissions')
            ->whereIn('id', $permissionIds)
            ->delete();
    }
}
