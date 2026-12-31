<?php

declare(strict_types=1);

namespace App\Domain\Article\Actions;

use App\Domain\ActivityLog\Services\ActivityLogWriteService;
use App\Domain\Article\Services\ArticleWriteService;
use App\Models\Article;
use Illuminate\Support\Facades\DB;
use Throwable;

/** 管理画面記事新規作成 */
final readonly class CreateAdminArticleAction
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
     * @param  array<string, mixed> $attributes  記事属性（category_ids / tag_ids 除く）
     * @param  list<int|string>     $categoryIds カテゴリ ID
     * @param  list<int|string>     $tagIds      タグ ID
     * @param  integer              $authorId    作成者 ID
     *
     * @throws Throwable 記事作成transactionが失敗した場合.
     */
    public function execute(array $attributes, array $categoryIds, array $tagIds, int $authorId): Article
    {
        return DB::transaction(function () use ($attributes, $categoryIds, $tagIds, $authorId): Article {
            $article = $this->articleWrite->create(
                $attributes,
                $categoryIds,
                $tagIds,
                $authorId,
            );
            $this->activityLogWrite->log('article.created', $article, actorId: $authorId);

            return $article;
        });
    }
}
