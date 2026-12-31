<?php

declare(strict_types=1);

namespace Database\Seeders\Dummy;

use Illuminate\Database\Seeder;

/** 管理ユーザー dummy の削除（/admin/users · backend） */
final class AdminDummyBackendUsersPurgeSeeder extends Seeder
{
    /**
     * シーダーの実行
     */
    public function run(): void
    {
        AdminDummySupport::purgeBackendUsers();
    }
}
