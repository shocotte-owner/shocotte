<?php

declare(strict_types=1);

namespace App\Domain\Page\Actions;

use App\Domain\Member\Policies\MemberSiteFlags;
use App\Domain\Page\Dto\PublicPageViewer;
use App\Domain\Page\Exceptions\PageNotFound;
use App\Domain\Page\Services\PageReadService;
use App\Enums\Visibility;
use App\Models\Page;

/** 公開済み normal ページを slug で取得 */
final readonly class FindPublishedNormalPageBySlugAction
{
    /**
     * @param  PageReadService $pageRead  ページ検索
     * @param  MemberSiteFlags $siteFlags 会員機能フラグ
     */
    public function __construct(
        private PageReadService $pageRead,
        private MemberSiteFlags $siteFlags,
    ) {}

    /**
     * 公開済み normal ページを slug で取得
     *
     * @param  string           $slug   ページslug
     * @param  PublicPageViewer $viewer 閲覧者
     *
     * @throws PageNotFound 閲覧可能なページが存在しない場合.
     */
    public function execute(string $slug, PublicPageViewer $viewer): Page
    {
        $page = $this->pageRead->findPublishedByTypeAndSlug('normal', $slug);
        if (
            $page === null
            || (
                $page->visibility !== Visibility::Public
                && (! $this->siteFlags->isEnabled() || ! $viewer->authenticated)
            )
        ) {
            throw new PageNotFound;
        }

        return $page;
    }
}
