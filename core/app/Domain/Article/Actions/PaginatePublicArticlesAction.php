<?php

declare(strict_types=1);

namespace App\Domain\Article\Actions;

use App\Domain\Article\Dto\PublicArticleViewer;
use App\Domain\Article\Services\ArticleReadService;
use App\Domain\Member\Policies\MemberSiteFlags;
use App\Models\Article;
use Illuminate\Pagination\LengthAwarePaginator;

/** 公開記事一覧 */
final readonly class PaginatePublicArticlesAction
{
    /**
     * @param  ArticleReadService $articleRead 記事検索
     * @param  MemberSiteFlags    $siteFlags   会員機能フラグ
     */
    public function __construct(
        private ArticleReadService $articleRead,
        private MemberSiteFlags $siteFlags,
    ) {}

    /**
     * @param  PublicArticleViewer $viewer 閲覧者
     * @return LengthAwarePaginator<int, Article>
     */
    public function execute(PublicArticleViewer $viewer): LengthAwarePaginator
    {
        return $this->articleRead->paginatePublic(
            $this->siteFlags->isEnabled() && $viewer->authenticated,
        );
    }
}
