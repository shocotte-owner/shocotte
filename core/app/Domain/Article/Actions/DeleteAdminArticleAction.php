<?php

declare(strict_types=1);

namespace App\Domain\Article\Actions;

use App\Domain\ActivityLog\Services\ActivityLogWriteService;
use App\Domain\Article\Services\ArticleWriteService;
use App\Models\Article;
use Illuminate\Support\Facades\DB;
use Throwable;

/** 管理画面記事削除 */
final readonly class DeleteAdminArticleAction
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
     * @param  Article $article 対象記事
     * @param  integer $actorId 操作者ID
     *
     * @throws Throwable 記事削除transactionが失敗した場合.
     */
    public function execute(Article $article, int $actorId): void
    {
        DB::transaction(function () use ($article, $actorId): void {
            $this->activityLogWrite->log('article.deleted', $article, actorId: $actorId);
            $this->articleWrite->delete($article);
        });
    }
}
