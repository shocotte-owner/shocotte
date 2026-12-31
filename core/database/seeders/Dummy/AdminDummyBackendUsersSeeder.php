<?php

declare(strict_types=1);

namespace Database\Seeders\Dummy;

use App\Enums\RoleSlug;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

/** 管理ユーザー一覧管理画面一覧の大量データ確認用 dummy（/admin/users · backend） */
final class AdminDummyBackendUsersSeeder extends Seeder
{
    /**
     * シーダーの実行
     */
    public function run(): void
    {
        AdminDummySupport::purgeBackendUsers();

        for ($i = 1; $i <= AdminDummySupport::BACKEND_USER_COUNT; $i++) {
            $num = AdminDummySupport::pad($i);

            User::query()->create([
                'name' => '[dummy] ダミー編集者 '.$num,
                'email' => AdminDummySupport::EMAIL_PREFIX.'editor.'.$num.'@'.AdminDummySupport::EMAIL_DOMAIN,
                'password' => Hash::make('password'),
                'role' => RoleSlug::Editor->value,
                'email_verified_at' => now(),
            ]);
        }
    }
}
