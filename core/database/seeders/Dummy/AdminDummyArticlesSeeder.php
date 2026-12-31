<?php

declare(strict_types=1);

namespace Database\Seeders\Dummy;

use App\Enums\ContentStatus;
use App\Enums\Visibility;
use App\Models\Article;
use Illuminate\Database\Seeder;

/** 記事一覧管理画面一覧の大量データ確認用 dummy（/admin/articles） */
final class AdminDummyArticlesSeeder extends Seeder
{
    /**
     * シーダーの実行
     */
    public function run(): void
    {
        AdminDummySupport::purgeArticles();

        $authorId = AdminDummySupport::adminUserId();

        for ($i = 1; $i <= AdminDummySupport::ARTICLE_COUNT; $i++) {
            $num = AdminDummySupport::pad($i);

            Article::query()->create([
                'title' => '[dummy] ダミー記事 '.$num,
                'slug' => AdminDummySupport::SLUG_PREFIX.'article-'.$num,
                'body' => '<p>管理画面一覧の大量データ確認用のダミー記事です。</p>',
                'excerpt' => 'ダミー記事 '.$num,
                'status' => ContentStatus::Published,
                'visibility' => Visibility::Public,
                'published_at' => now()->subDays(AdminDummySupport::ARTICLE_COUNT - $i),
                'author_id' => $authorId,
            ]);
        }
    }
}
