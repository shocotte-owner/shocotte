<?php

declare(strict_types=1);

namespace App\Domain\Article\Actions;

use App\Domain\Article\Dto\PublicArticleViewer;
use App\Domain\Article\Exceptions\ArticleNotFound;
use App\Domain\Article\Services\ArticleReadService;
use App\Domain\Member\Policies\MemberSiteFlags;
use App\Enums\Visibility;
use App\Models\Article;

/** 公開済み記事を slug で取得 */
final readonly class FindPublishedArticleBySlugAction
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
     * 公開済み記事を slug で取得
     *
     * @param  string              $slug   記事slug
     * @param  PublicArticleViewer $viewer 閲覧者
     *
     * @throws ArticleNotFound 閲覧可能な記事が存在しない場合.
     */
    public function execute(string $slug, PublicArticleViewer $viewer): Article
    {
        $article = $this->articleRead->findPublishedBySlug($slug);
        if (
            $article === null
            || (
                $article->visibility !== Visibility::Public
                && (! $this->siteFlags->isEnabled() || ! $viewer->authenticated)
            )
        ) {
            throw new ArticleNotFound;
        }

        return $article;
    }
}
