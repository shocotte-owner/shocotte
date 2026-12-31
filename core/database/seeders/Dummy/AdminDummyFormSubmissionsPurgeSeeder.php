<?php

declare(strict_types=1);

namespace Database\Seeders\Dummy;

use Illuminate\Database\Seeder;

/** フォーム送信 dummy の削除（/admin/form-submissions） */
final class AdminDummyFormSubmissionsPurgeSeeder extends Seeder
{
    /**
     * シーダーの実行
     */
    public function run(): void
    {
        AdminDummySupport::purgeFormSubmissions();
    }
}
