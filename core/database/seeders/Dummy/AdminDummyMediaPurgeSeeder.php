<?php

declare(strict_types=1);

namespace Database\Seeders\Dummy;

use Illuminate\Database\Seeder;

/** メディア dummy の削除（/admin/media） */
final class AdminDummyMediaPurgeSeeder extends Seeder
{
    /**
     * シーダーの実行
     */
    public function run(): void
    {
        AdminDummySupport::purgeMedia();
    }
}
