<?php

declare(strict_types=1);

namespace App\Domain\Page\Services;

use App\Domain\Locale\Services\TranslatableContentService;
use App\Domain\Page\Dto\NotFoundPageAdminResult;
use App\Domain\Page\Dto\NotFoundPagePublicResult;
use App\Domain\Page\Enums\NotFoundPage;
use App\Enums\ContentStatus;
use App\Enums\Visibility;
use App\Models\Page;
use App\Support\PublicLocale;
use Illuminate\Support\Facades\DB;
use Throwable;

/**
 * 404 専用固定ページの読取・保存・削除
 */
final class NotFoundPageService
{
    /**
     * @param TranslatableContentService $translatableContent Translatable 解決
     */
    public function __construct(
        private readonly TranslatableContentService $translatableContent,
    ) {}

    /**
     * 管理向けの登録状態と locale マップを返す
     */
    public function loadAdmin(): NotFoundPageAdminResult
    {
        $page = $this->findRow();
        if ($page === null) {
            return new NotFoundPageAdminResult(
                registered: false,
                title: null,
                body: null,
            );
        }

        return new NotFoundPageAdminResult(
            registered: true,
            title: $this->asLocaleMap($page->title),
            body: $this->asLocaleMap($page->body),
        );
    }

    /**
     * 訪問者向けに解決する。未登録なら null
     *
     * @param string|null $visitorLocale 訪問者 locale
     */
    public function loadPublic(?string $visitorLocale): ?NotFoundPagePublicResult
    {
        $page = $this->findRow();
        if ($page === null) {
            return null;
        }

        $locale = $visitorLocale ?? PublicLocale::fallback();

        $title = $this->translatableContent->resolveString(
            $this->asLocaleMap($page->title),
            $locale,
        );
        if ($title === null || $title === '') {
            $title = $this->translatableContent->resolvePrimaryString(
                $this->asLocaleMap($page->title),
            ) ?? '';
        }

        if ($title === '') {
            return null;
        }

        $body = $this->translatableContent->resolveString(
            $this->asLocaleMap($page->body),
            $locale,
        );

        return new NotFoundPagePublicResult(
            title: $title,
            body: $body !== null && $body !== '' ? $body : null,
        );
    }

    /**
     * title / body を保存して登録する（無ければ作成）
     *
     * @param mixed $title Title（string または locale マップ）
     * @param mixed $body  Body（string または locale マップ）
     *
     * @throws Throwable トランザクション内の保存に失敗した場合
     */
    public function save(mixed $title, mixed $body): NotFoundPageAdminResult
    {
        $titleMap = $this->translatableContent->normalizeForStorage($title) ?? [];
        $bodyMap = $this->translatableContent->normalizeForStorage($body) ?? [];

        DB::transaction(function () use ($titleMap, $bodyMap): void {
            $page = $this->findRow();
            $attributes = [
                'title' => $titleMap,
                'body' => $bodyMap,
                'slug' => NotFoundPage::Slug,
                'page_type' => NotFoundPage::PageType,
                'status' => ContentStatus::Published,
                'visibility' => Visibility::Public,
                'published_at' => null,
                'meta_title' => null,
                'meta_description' => null,
                'eyebrow' => null,
                'lead' => null,
                'hero_media_id' => null,
                'cta_label' => null,
                'cta_href' => null,
                'form_parts' => null,
                'filter_category_id' => null,
                'filter_tag_id' => null,
            ];

            if ($page === null) {
                Page::query()->create($attributes);

                return;
            }

            $page->update($attributes);
        });

        return $this->loadAdmin();
    }

    /**
     * 専用ページを削除して未登録に戻す
     */
    public function clear(): void
    {
        $page = $this->findRow();
        if ($page === null) {
            return;
        }

        $page->delete();
    }

    /**
     * 専用行を取得する
     */
    private function findRow(): ?Page
    {
        return Page::query()
            ->where('page_type', NotFoundPage::PageType)
            ->where('slug', NotFoundPage::Slug)
            ->first();
    }

    /**
     * @param mixed $value モデル属性
     * @return array<string, string>|null
     */
    private function asLocaleMap(mixed $value): ?array
    {
        if (! is_array($value)) {
            return null;
        }

        $map = array_filter($value, function ($text, $locale) {
            return is_string($locale) && is_string($text);
        }, ARRAY_FILTER_USE_BOTH);

        return $map === [] ? null : $map;
    }
}
