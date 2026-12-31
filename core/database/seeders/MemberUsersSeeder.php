<?php

declare(strict_types=1);

namespace Database\Seeders;

use App\Enums\RoleSlug;
use App\Models\Role;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

/**
 * 会員だけを 30 人登録する
 *
 * 実行:
 *   php artisan db:seed --class=Database\\Seeders\\MemberUsersSeeder
 */
final class MemberUsersSeeder extends Seeder
{
    /** 登録する会員数 */
    private const int COUNT = 30;

    /**
     * シーダーの実行
     */
    public function run(): void
    {
        $roleId = Role::query()->where('slug', RoleSlug::Customer->value)->value('id');

        for ($i = 1; $i <= self::COUNT; $i++) {
            $num = str_pad((string) $i, 2, '0', STR_PAD_LEFT);

            User::query()->updateOrCreate(
                ['email' => 'member'.$num.'@example.com'],
                [
                    'name' => '会員'.$num,
                    'password' => Hash::make('password'),
                    'role' => RoleSlug::Customer->value,
                    'role_id' => is_numeric($roleId) ? (int) $roleId : null,
                    'email_verified_at' => now(),
                ],
            );
        }
    }
}
