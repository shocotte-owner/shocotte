<?php

declare(strict_types=1);

namespace Database\Seeders;

use App\Enums\RoleSlug;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

/**
 * 初期ロール（admin / editor / customer）を roles に入れる
 *
 * users.role_id の参照先にもなる
 */
class DefaultRolesSeeder extends Seeder
{
    /**
     * シーダーの実行
     */
    public function run(): void
    {
        foreach (RoleSlug::cases() as $role) {
            DB::table('roles')->updateOrInsert(
                ['slug' => $role->value],
                [
                    'name' => $role->label(),
                    'can_access_backend' => $role->canAccessBackend(),
                    'is_builtin' => true,
                    'updated_at' => now(),
                    'created_at' => now(),
                ],
            );
        }
    }
}
