<?php

declare(strict_types=1);

namespace Database\Seeders\Dummy;

use App\Models\FormSubmission;
use Illuminate\Database\Seeder;

/** フォーム送信一覧管理画面一覧の大量データ確認用 dummy（/admin/form-submissions） */
final class AdminDummyFormSubmissionsSeeder extends Seeder
{
    /**
     * シーダーの実行
     */
    public function run(): void
    {
        AdminDummySupport::purgeFormSubmissions();

        for ($i = 1; $i <= AdminDummySupport::FORM_SUBMISSION_COUNT; $i++) {
            $num = AdminDummySupport::pad($i, 3);

            FormSubmission::query()->create([
                'form_slug' => AdminDummySupport::FORM_SLUG,
                'payload' => [
                    'name' => 'ダミー送信者 '.$num,
                    'email' => AdminDummySupport::EMAIL_PREFIX.'submission.'.$num.'@'.AdminDummySupport::EMAIL_DOMAIN,
                    'message' => '管理画面一覧の大量データ確認用のダミー問い合わせ '.$num,
                ],
                'labels' => [
                    'name' => 'お名前',
                    'email' => 'メールアドレス',
                    'message' => 'お問い合わせ内容',
                ],
                'viewed_at' => $i % 3 === 0 ? now() : null,
                'created_at' => now()->subHours(AdminDummySupport::FORM_SUBMISSION_COUNT - $i),
                'updated_at' => now()->subHours(AdminDummySupport::FORM_SUBMISSION_COUNT - $i),
            ]);
        }
    }
}
