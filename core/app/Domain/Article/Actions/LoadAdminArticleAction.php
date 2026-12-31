<?php

declare(strict_types=1);

namespace App\Domain\Article\Actions;

use App\Domain\Article\Services\ArticleReadService;
use App\Models\Article;

/** 管理画面記事詳細用に関連を先読み */
final readonly class LoadAdminArticleAction
{
    /**
     * @param  ArticleReadService $articleRead 記事検索
     */
    public function __construct(private ArticleReadService $articleRead) {}

    /** @param  Article $article 対象記事 */
    public function execute(Article $article): Article
    {
        return $this->articleRead->loadAdminDetail($article);
    }
}
