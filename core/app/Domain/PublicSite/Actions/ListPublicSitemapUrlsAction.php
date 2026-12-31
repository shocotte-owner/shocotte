<?php

declare(strict_types=1);

namespace App\Domain\PublicSite\Actions;

use App\Domain\Article\Services\ArticleReadService;
use App\Domain\Page\Services\PageReadService;

/** 公開 sitemap 用 URL 一覧（会員限定コンテンツは除外） */
final readonly class ListPublicSitemapUrlsAction
{
    /**
     * @param  ArticleReadService $articleRead 記事検索
     * @param  PageReadService    $pageRead    ページ検索
     */
    public function __construct(
        private ArticleReadService $articleRead,
        private PageReadService $pageRead,
    ) {}

    /**
     * @return array{
     *     pages: list<string>,
     *     forms: list<string>,
     *     articles: list<string>,
     * }
     */
    public function execute(): array
    {
        $pages = $this->pageRead->listPublicSitemapSlugs(['normal', 'articles']);
        $forms = $this->pageRead->listPublicSitemapSlugs(['form']);

        $articles = $this->articleRead->listPublicSitemapSlugs();

        return [
            'pages' => $pages,
            'forms' => $forms,
            'articles' => $articles,
        ];
    }
}
