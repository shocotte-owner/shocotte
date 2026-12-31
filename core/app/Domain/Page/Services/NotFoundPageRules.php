<?php

declare(strict_types=1);

namespace App\Domain\Page\Services;

use App\Domain\Page\Enums\NotFoundPage;
use App\Domain\Page\Exceptions\NotFoundPageProtected;
use App\Models\Page;
use Illuminate\Validation\ValidationException;

/**
 * 専用 404 ページを通常 CRUD から守る契約
 */
final class NotFoundPageRules
{
    /**
     * 専用 404 ページか
     *
     * @param Page $page 対象
     */
    public function isNotFoundPage(Page $page): bool
    {
        return NotFoundPage::matches((string) $page->page_type, (string) $page->slug);
    }

    /**
     * 通常 pages API から削除できない
     *
     * @param Page $page 対象
     *
     * @throws NotFoundPageProtected 専用 404 の場合
     */
    public function assertDeletable(Page $page): void
    {
        if ($this->isNotFoundPage($page)) {
            throw new NotFoundPageProtected;
        }
    }

    /**
     * 通常 pages API から更新できない。作成で not_found / 予約 slug も拒否する
     *
     * @param Page|null            $existing   更新時の既存行（作成時 null）
     * @param array<string, mixed> $attributes 保存予定属性（snake）
     *
     * @throws NotFoundPageProtected 既存が専用 404 の場合
     * @throws ValidationException   作成・属性が契約外の場合
     */
    public function assertWritable(?Page $existing, array $attributes): void
    {
        if ($existing !== null && $this->isNotFoundPage($existing)) {
            throw new NotFoundPageProtected;
        }

        $pageType = $this->resolvedPageType($existing, $attributes);
        $slug = $this->resolvedSlug($existing, $attributes);

        if ($pageType === NotFoundPage::PageType) {
            throw ValidationException::withMessages([
                'page_type' => [__('admin.errors.not_found_page_type_forbidden')],
            ]);
        }

        if ($slug !== '' && NotFoundPage::isReservedSlug($slug)) {
            throw ValidationException::withMessages([
                'slug' => [__('admin.errors.page_slug_reserved')],
            ]);
        }
    }

    /**
     * @param Page|null            $existing   既存
     * @param array<string, mixed> $attributes 属性
     */
    private function resolvedPageType(?Page $existing, array $attributes): string
    {
        if (array_key_exists('page_type', $attributes)) {
            return (string) $attributes['page_type'];
        }

        return $existing !== null ? (string) $existing->page_type : '';
    }

    /**
     * @param Page|null            $existing   既存
     * @param array<string, mixed> $attributes 属性
     */
    private function resolvedSlug(?Page $existing, array $attributes): string
    {
        if (array_key_exists('slug', $attributes)) {
            return strtolower((string) $attributes['slug']);
        }

        return $existing !== null ? strtolower((string) $existing->slug) : '';
    }
}
