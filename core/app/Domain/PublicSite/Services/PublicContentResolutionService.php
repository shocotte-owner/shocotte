<?php

declare(strict_types=1);

namespace App\Domain\PublicSite\Services;

use App\Domain\Article\Services\ArticleReadService;
use App\Domain\FormBuilder\Services\PublicFormDefinitionService;
use App\Domain\Page\Enums\PublicResolveReservedSlug;
use App\Domain\Page\Services\PageReadService;
use App\Domain\PublicSite\Dto\ArticlesHubContent;
use App\Domain\PublicSite\Dto\PublicSiteViewer;
use App\Domain\PublicSite\Dto\ResolvedPublicContent;
use App\Domain\PublicSite\Enums\PublicContentKind;
use App\Domain\PublicSite\Policies\PublicContentVisibility;
use App\Domain\PublicSite\ValueObjects\TopArticlesLimit;
use App\Domain\Setting\Dto\SettingSnapshot;
use App\Domain\Setting\Services\SettingReadService;

/**
 * 公開slugをpage・articles hub・formへ解決する
 */
final readonly class PublicContentResolutionService
{
    /**
     * @param ArticleReadService          $articleRead 記事読取
     * @param PageReadService             $pageRead    ページ読取
     * @param PublicFormDefinitionService $publicForms フォーム定義
     * @param SettingReadService          $settingRead 設定読取
     * @param PublicContentVisibility     $visibility  公開可否
     * @param PublicContentDataMapper     $mapper      DTO投影
     */
    public function __construct(
        private ArticleReadService $articleRead,
        private PageReadService $pageRead,
        private PublicFormDefinitionService $publicForms,
        private SettingReadService $settingRead,
        private PublicContentVisibility $visibility,
        private PublicContentDataMapper $mapper,
    ) {}

    /**
     * @param string           $slug   URL slug
     * @param PublicSiteViewer $viewer 閲覧者
     */
    public function resolve(
        string $slug,
        PublicSiteViewer $viewer,
    ): ?ResolvedPublicContent {
        if (PublicResolveReservedSlug::blocksResolve($slug)) {
            return null;
        }

        $settings = $this->settingRead->snapshot();

        return $this->resolveArticlesHub($slug, $viewer, $settings)
            ?? $this->resolveForm($slug, $viewer, $settings)
            ?? $this->resolveNormalPage($slug, $viewer, $settings);
    }

    /**
     * @param string           $slug     URL slug
     * @param PublicSiteViewer $viewer   閲覧者
     * @param SettingSnapshot  $settings 設定snapshot
     */
    private function resolveArticlesHub(
        string $slug,
        PublicSiteViewer $viewer,
        SettingSnapshot $settings,
    ): ?ResolvedPublicContent {
        $page = $this->pageRead->findPublishedByTypeAndSlug('articles', $slug);
        if ($page === null || ! $this->visibility->isVisible($page->visibility, $viewer, $settings)) {
            return null;
        }

        $articles = $this->articleRead->paginatePublic(
            $this->visibility->canViewMemberOnly($viewer, $settings),
            $page->filter_category_id,
            $page->filter_tag_id,
            TopArticlesLimit::normalize($page->articles_per_page),
        );

        $pageData = $this->mapper->page($page, $viewer->visitorLocale);

        return new ResolvedPublicContent(
            kind: PublicContentKind::ArticlesHub,
            page: $pageData,
            articlesHub: new ArticlesHubContent(
                title: $pageData->title,
                slug: $page->slug,
                eyebrow: $pageData->extras->eyebrow,
                introHtml: $pageData->body ?? '',
                metaTitle: $pageData->metaTitle,
                metaDescription: $pageData->metaDescription,
                articles: $this->mapper->articles($articles, $viewer->visitorLocale),
            ),
        );
    }

    /**
     * @param string           $slug     URL slug
     * @param PublicSiteViewer $viewer   閲覧者
     * @param SettingSnapshot  $settings 設定snapshot
     */
    private function resolveForm(
        string $slug,
        PublicSiteViewer $viewer,
        SettingSnapshot $settings,
    ): ?ResolvedPublicContent {
        $page = $this->pageRead->findPublishedByTypeAndSlug('form', $slug);
        if ($page === null || ! $this->visibility->isVisible($page->visibility, $viewer, $settings)) {
            return null;
        }

        return new ResolvedPublicContent(
            kind: PublicContentKind::Form,
            page: $this->mapper->page($page, $viewer->visitorLocale),
            canonicalPath: '/forms/'.$slug,
            form: $this->publicForms->toResult($page, $viewer->visitorLocale),
        );
    }

    /**
     * @param string           $slug     URL slug
     * @param PublicSiteViewer $viewer   閲覧者
     * @param SettingSnapshot  $settings 設定snapshot
     */
    private function resolveNormalPage(
        string $slug,
        PublicSiteViewer $viewer,
        SettingSnapshot $settings,
    ): ?ResolvedPublicContent {
        $page = $this->pageRead->findPublishedByTypeAndSlug('normal', $slug);
        if ($page === null || ! $this->visibility->isVisible($page->visibility, $viewer, $settings)) {
            return null;
        }

        return new ResolvedPublicContent(
            kind: PublicContentKind::Page,
            page: $this->mapper->page($page, $viewer->visitorLocale),
        );
    }
}
