<?php

declare(strict_types=1);

namespace App\Domain\PublicSite\Services;

use App\Domain\Article\Services\ArticleReadService;
use App\Domain\PublicSite\Dto\PaginatedArticlesData;
use App\Domain\PublicSite\Dto\PublicSiteViewer;
use App\Domain\PublicSite\Dto\TopPageContent;
use App\Domain\PublicSite\Dto\TopSection;
use App\Domain\PublicSite\Enums\TopPageMode;
use App\Domain\PublicSite\Policies\PublicContentVisibility;
use App\Domain\Setting\Dto\SettingSnapshot;
use App\Domain\Setting\Services\SettingReadService;
use App\Enums\TopSectionsSettingKey;

/**
 * TOP ページの表示モードとセクション列を解決する
 */
final readonly class TopPageResolutionService
{
    /**
     * @param ArticleReadService             $articleRead     記事読取
     * @param SettingReadService             $settingRead     設定読取
     * @param PublicContentVisibility        $visibility      公開可否
     * @param PublicContentDataMapper        $mapper          DTO投影
     * @param TopSectionsService             $topSections     TOP セクション JSON
     * @param PublicContentResolutionService $publicContent   公開 slug 解決
     * @param TopSettingsTranslatableCodec   $topTranslatable TOP translatable encode/decode
     */
    public function __construct(
        private ArticleReadService $articleRead,
        private SettingReadService $settingRead,
        private PublicContentVisibility $visibility,
        private PublicContentDataMapper $mapper,
        private TopSectionsService $topSections,
        private PublicContentResolutionService $publicContent,
        private TopSettingsTranslatableCodec $topTranslatable,
    ) {}

    /**
     * @param PublicSiteViewer $viewer 閲覧者
     */
    public function resolve(PublicSiteViewer $viewer): TopPageContent
    {
        $settings = $this->settingRead->snapshot();
        $siteName = $settings->get('site_name', 'Shocotte') ?? 'Shocotte';
        $siteDescription = $this->topTranslatable->resolveStoredText(
            $settings->get('site_description', '') ?? '',
            $viewer->visitorLocale,
        ) ?? '';
        $mode = TopPageMode::fromSetting(
            $settings->get(TopSectionsSettingKey::Display->value),
        );
        $slug = trim((string) ($settings->get(TopSectionsSettingKey::Slug->value, '') ?? ''));

        if ($mode === TopPageMode::Page && $slug !== '') {
            $resolved = $this->publicContent->resolve($slug, $viewer);
            if ($resolved !== null && $resolved->page !== null) {
                return new TopPageContent(
                    mode: TopPageMode::Page,
                    siteName: $siteName,
                    siteDescription: $siteDescription,
                    page: $resolved->page,
                );
            }
        }

        $sections = $this->topSections->parseLenient(
            $settings->get(TopSectionsSettingKey::Sections->value, '[]'),
            $viewer->visitorLocale,
        );
        $articles = $this->topSections->containsArticles($sections)
            ? $this->paginateArticles($viewer, $settings, $sections)
            : null;

        return new TopPageContent(
            mode: TopPageMode::Sections,
            siteName: $siteName,
            siteDescription: $siteDescription,
            metaTitle: $this->resolveTranslatableSetting(
                $settings,
                TopSectionsSettingKey::MetaTitle,
                $viewer->visitorLocale,
            ),
            metaDescription: $this->resolveTranslatableSetting(
                $settings,
                TopSectionsSettingKey::MetaDescription,
                $viewer->visitorLocale,
            ),
            articles: $articles,
            sections: $sections,
        );
    }

    /**
     * translatable 設定を訪問者 locale で解決する
     *
     * @param SettingSnapshot       $settings      設定 snapshot
     * @param TopSectionsSettingKey $key           設定キー
     * @param string                $visitorLocale 訪問者 locale
     */
    private function resolveTranslatableSetting(
        SettingSnapshot $settings,
        TopSectionsSettingKey $key,
        string $visitorLocale,
    ): ?string {
        $raw = trim((string) ($settings->get($key->value, '') ?? ''));
        if ($raw === '') {
            return null;
        }

        $resolved = $this->topTranslatable->resolveStoredText($raw, $visitorLocale);
        if ($resolved === null || trim($resolved) === '') {
            return null;
        }

        return trim($resolved);
    }

    /**
     * 公開記事一覧を 1 回だけ読む
     *
     * @param PublicSiteViewer $viewer   閲覧者
     * @param SettingSnapshot  $settings 設定snapshot
     * @param list<TopSection> $sections セクション列
     */
    private function paginateArticles(
        PublicSiteViewer $viewer,
        SettingSnapshot $settings,
        array $sections,
    ): PaginatedArticlesData {
        return $this->mapper->articles(
            $this->articleRead->paginatePublic(
                $this->visibility->canViewMemberOnly($viewer, $settings),
                perPage: $this->topSections->articlesDisplayLimit($sections),
            ),
            $viewer->visitorLocale,
        );
    }
}
