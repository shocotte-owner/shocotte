<?php

declare(strict_types=1);

namespace App\Domain\FormBuilder\Services;

use App\Domain\FormBuilder\Dto\PublicFormResult;
use App\Domain\Locale\Services\TranslatableContentService;
use App\Domain\Locale\Services\TranslatableOptionsService;
use App\Domain\Member\Policies\MemberSiteFlags;
use App\Domain\Page\Dto\PublicPageViewer;
use App\Domain\Page\Exceptions\PageNotFound;
use App\Domain\Page\Services\PageReadService;
use App\Enums\Visibility;
use App\Models\Page;

/**
 * 公開フォーム定義の取得・出力準備
 */
final readonly class PublicFormDefinitionService
{
    /**
     * @param PageReadService            $pageRead            ページ検索
     * @param MemberSiteFlags            $siteFlags           会員機能フラグ
     * @param TranslatableContentService $translatableContent Translatable 解決
     * @param TranslatableOptionsService $optionsTranslatable 選択肢 Translatable 解決
     * @param FormSuccessMessage         $successMessage      完了メッセージ
     */
    public function __construct(
        private PageReadService $pageRead,
        private MemberSiteFlags $siteFlags,
        private TranslatableContentService $translatableContent,
        private TranslatableOptionsService $optionsTranslatable,
        private FormSuccessMessage $successMessage,
    ) {}

    /**
     * 閲覧可能な公開フォームページを取得する
     *
     * @param  string           $slug   フォームslug
     * @param  PublicPageViewer $viewer 閲覧者
     *
     * @throws PageNotFound 閲覧可能なフォームが存在しない場合.
     */
    public function findVisiblePage(string $slug, PublicPageViewer $viewer): Page
    {
        $page = $this->pageRead->findPublishedByTypeAndSlug('form', $slug);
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

    /**
     * 公開フォームDTOへ変換する
     *
     * @param Page   $page          フォーム固定ページ
     * @param string $visitorLocale 訪問者 locale
     */
    public function toResult(Page $page, string $visitorLocale): PublicFormResult
    {
        return new PublicFormResult(
            id: $page->id,
            title: $this->translatableContent->resolveString($page->title, $visitorLocale) ?? '',
            slug: $page->slug,
            eyebrow: $this->translatableContent->resolveString($page->eyebrow, $visitorLocale),
            body: $this->translatableContent->resolveString($page->body, $visitorLocale),
            metaTitle: $this->translatableContent->resolveString($page->meta_title, $visitorLocale),
            metaDescription: $this->translatableContent->resolveString($page->meta_description, $visitorLocale),
            successMessage: $this->successMessage->forPage($page, $visitorLocale),
            parts: FormPartsNormalizer::toPublicParts(
                $page->form_parts,
                $visitorLocale,
                $this->translatableContent,
                $this->optionsTranslatable,
            ),
        );
    }
}
