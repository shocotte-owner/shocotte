<?php

declare(strict_types=1);

namespace Database\Seeders;

use App\Enums\RoleSlug;
use App\Models\Role;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

/**
 * 初期ユーザ（管理者・編集者・会員）
 *
 * 管理者は config('shocotte.init_admin')（.env の SHOCOTTE_INIT_ADMIN_*）から作成する
 */
class DefaultUsersSeeder extends Seeder
{
    /**
     * シーダーの実行
     */
    public function run(): void
    {
        /** @var array{email?: string, password?: string, name?: string} $initAdmin */
        $initAdmin = config('shocotte.init_admin', []);
        $adminEmail = (string) ($initAdmin['email'] ?? 'admin@example.com');
        $adminPassword = (string) ($initAdmin['password'] ?? 'password');
        $adminName = (string) ($initAdmin['name'] ?? '管理者');

        User::updateOrCreate(
            ['email' => $adminEmail],
            [
                'name' => $adminName,
                'password' => Hash::make($adminPassword),
                'role' => RoleSlug::Admin->value,
                'role_id' => $this->roleId(RoleSlug::Admin),
                'is_superuser' => true,
                'email_verified_at' => now(),
            ],
        );

        User::updateOrCreate(
            ['email' => 'editor@example.com'],
            [
                'name' => '編集者',
                'password' => Hash::make('password'),
                'role' => RoleSlug::Editor->value,
                'role_id' => $this->roleId(RoleSlug::Editor),
                'email_verified_at' => now(),
            ],
        );

        // 会員（カスタマー）のデモアカウント。管理画面には入れない
        User::updateOrCreate(
            ['email' => 'customer@example.com'],
            [
                'name' => '会員',
                'password' => Hash::make('password1'),
                'role' => RoleSlug::Customer->value,
                'role_id' => $this->roleId(RoleSlug::Customer),
                'email_verified_at' => now(),
            ],
        );
    }

    /**
     * @param RoleSlug $slug ロール
     */
    private function roleId(RoleSlug $slug): ?int
    {
        $id = Role::query()->where('slug', $slug->value)->value('id');

        return $id === null ? null : (int) $id;
    }
}
