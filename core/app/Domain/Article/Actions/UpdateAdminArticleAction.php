<?php

declare(strict_types=1);

namespace App\Domain\Article\Actions;

use App\Domain\ActivityLog\Services\ActivityLogWriteService;
use App\Domain\Article\Services\ArticleWriteService;
use App\Models\Article;
use Illuminate\Support\Facades\DB;
use Throwable;

/** 管理画面記事更新 */
final readonly class UpdateAdminArticleAction
{
    /**
     * @param  ArticleWriteService     $articleWrite     記事書き込み
     * @param  ActivityLogWriteService $activityLogWrite 操作履歴書き込み
     */
    public function __construct(
        private ArticleWriteService $articleWrite,
        private ActivityLogWriteService $activityLogWrite,
    ) {}

    /**
     * @param  Article              $article     対象記事
     * @param  array<string, mixed> $attributes  記事属性（category_ids / tag_ids 除く）
     * @param  list<int|string>     $categoryIds カテゴリ ID
     * @param  list<int|string>     $tagIds      タグ ID
     * @param  integer              $actorId     操作者 ID
     *
     * @throws Throwable 記事更新transactionが失敗した場合.
     */
    public function execute(
        Article $article,
        array $attributes,
        array $categoryIds,
        array $tagIds,
        int $actorId,
    ): Article {
        return DB::transaction(function () use ($article, $attributes, $categoryIds, $tagIds, $actorId): Article {
            $updated = $this->articleWrite->update(
                $article,
                $attributes,
                $categoryIds,
                $tagIds,
            );
            $this->activityLogWrite->log('article.updated', $updated, actorId: $actorId);

            return $updated;
        });
    }
}
