<?php

declare(strict_types=1);

namespace Database\Seeders\Dummy;

use App\Enums\ContentStatus;
use App\Enums\Visibility;
use App\Models\Page;
use Illuminate\Database\Seeder;

/** 固定ページ一覧管理画面一覧の大量データ確認用 dummy（/admin/pages） */
final class AdminDummyPagesSeeder extends Seeder
{
    /**
     * シーダーの実行
     */
    public function run(): void
    {
        AdminDummySupport::purgePages();

        for ($i = 1; $i <= AdminDummySupport::PAGE_COUNT; $i++) {
            $num = AdminDummySupport::pad($i);

            Page::query()->create([
                'title' => '[dummy] ダミー固定ページ '.$num,
                'slug' => AdminDummySupport::SLUG_PREFIX.'page-'.$num,
                'body' => '<p>管理画面一覧の大量データ確認用のダミー固定ページです。</p>',
                'page_type' => 'normal',
                'status' => ContentStatus::Published,
                'visibility' => Visibility::Public,
                'published_at' => now()->subDays(AdminDummySupport::PAGE_COUNT - $i),
            ]);
        }
    }
}
