<?php

declare(strict_types=1);

namespace Database\Seeders\Dummy;

use App\Enums\RoleSlug;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

/** 会員一覧管理画面一覧の大量データ確認用 dummy（/admin/users · customers） */
final class AdminDummyCustomersSeeder extends Seeder
{
    /**
     * シーダーの実行
     */
    public function run(): void
    {
        AdminDummySupport::purgeCustomers();

        for ($i = 1; $i <= AdminDummySupport::CUSTOMER_COUNT; $i++) {
            $num = AdminDummySupport::pad($i, 3);

            User::query()->create([
                'name' => '[dummy] ダミー会員 '.$num,
                'email' => AdminDummySupport::EMAIL_PREFIX.'customer.'.$num.'@'.AdminDummySupport::EMAIL_DOMAIN,
                'password' => Hash::make('password'),
                'role' => RoleSlug::Customer->value,
                'email_verified_at' => $i % 4 === 0 ? null : now(),
            ]);
        }
    }
}
