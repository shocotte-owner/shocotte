<?php

declare(strict_types=1);

namespace Database\Seeders\Dummy;

use Illuminate\Database\Seeder;

/** 操作履歴 dummy の削除（/admin/activity） */
final class AdminDummyActivityPurgeSeeder extends Seeder
{
    /**
     * シーダーの実行
     */
    public function run(): void
    {
        AdminDummySupport::purgeActivityLogs();
    }
}
