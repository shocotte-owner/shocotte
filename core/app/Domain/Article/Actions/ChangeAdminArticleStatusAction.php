<?php

declare(strict_types=1);

namespace App\Domain\Article\Actions;

use App\Domain\ActivityLog\Services\ActivityLogWriteService;
use App\Domain\Article\Services\ArticleWriteService;
use App\Enums\ContentStatus;
use App\Models\Article;
use Illuminate\Support\Facades\DB;
use Throwable;

/** 管理画面記事の status のみ更新（関連は触らない） */
final readonly class ChangeAdminArticleStatusAction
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
     * @param  Article       $article 対象記事
     * @param  ContentStatus $status  新しい公開ステータス
     * @param  integer       $actorId 操作者ID
     *
     * @throws Throwable Status更新transactionが失敗した場合.
     */
    public function execute(Article $article, ContentStatus $status, int $actorId): Article
    {
        return DB::transaction(function () use ($article, $status, $actorId): Article {
            $updated = $this->articleWrite->changeStatus($article, $status);
            $this->activityLogWrite->log('article.updated', $updated, actorId: $actorId);

            return $updated;
        });
    }
}
