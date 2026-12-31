<?php

declare(strict_types=1);

namespace Database\Seeders\Dummy;

use App\Models\ActivityLog;
use Illuminate\Database\Seeder;

/** 操作履歴一覧管理画面一覧の大量データ確認用 dummy（/admin/activity） */
final class AdminDummyActivitySeeder extends Seeder
{
    /**
     * シーダーの実行
     */
    public function run(): void
    {
        AdminDummySupport::purgeActivityLogs();

        $userId = AdminDummySupport::adminUserId();
        $subjects = ['article', 'page', 'media', 'user', 'setting'];

        for ($i = 1; $i <= AdminDummySupport::ACTIVITY_COUNT; $i++) {
            $num = AdminDummySupport::pad($i, 3);
            $subject = $subjects[$i % count($subjects)];

            ActivityLog::query()->create([
                'user_id' => $userId,
                'action' => AdminDummySupport::ACTION_PREFIX.$subject.'.updated.'.$num,
                'subject_type' => ucfirst($subject),
                'subject_id' => $i,
                'context' => ['dummy' => true, 'index' => $i],
                'created_at' => now()->subMinutes(AdminDummySupport::ACTIVITY_COUNT - $i),
                'updated_at' => now()->subMinutes(AdminDummySupport::ACTIVITY_COUNT - $i),
            ]);
        }
    }
}
