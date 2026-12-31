<?php

declare(strict_types=1);

namespace App\Domain\Page\Services;

use App\Domain\Page\Enums\ArticlesParentPage;
use App\Domain\Page\Enums\PublicResolveReservedSlug;
use App\Domain\Page\Exceptions\ArticlesParentPageProtected;
use App\Models\Page;
use Illuminate\Validation\ValidationException;

/**
 * 親記事一覧・ハブの不変条件
 */
final class ArticlesListPageRules
{
    /**
     * 親の記事一覧 Page か
     *
     * @param Page $page 対象
     */
    public function isParent(Page $page): bool
    {
        return ArticlesParentPage::matches((string) $page->page_type, (string) $page->slug);
    }

    /**
     * 親一覧は削除できない
     *
     * @param Page $page 対象
     *
     * @throws ArticlesParentPageProtected 親一覧の場合
     */
    public function assertDeletable(Page $page): void
    {
        if ($this->isParent($page)) {
            throw new ArticlesParentPageProtected;
        }
    }

    /**
     * 作成・更新属性が不変条件に合うことを検証する
     *
     * @param  Page|null            $existing   更新時の既存行（作成時 null）
     * @param  array<string, mixed> $attributes 保存予定属性（snake）
     *
     * @throws ValidationException 契約違反
     */
    public function assertWritable(?Page $existing, array $attributes): void
    {
        if ($existing !== null && $this->isParent($existing)) {
            $this->assertParentUpdate($attributes);

            return;
        }

        $pageType = $this->resolvedPageType($existing, $attributes);
        $slug = $this->resolvedSlug($existing, $attributes);

        if ($pageType === ArticlesParentPage::PageType && ArticlesParentPage::isParentSlug($slug)) {
            $this->assertParentFiltersNull($attributes);

            return;
        }

        if ($slug !== '' && $this->isForbiddenAssignableSlug($slug)) {
            throw ValidationException::withMessages([
                'slug' => [__('admin.errors.page_slug_reserved')],
            ]);
        }
    }

    /**
     * @param array<string, mixed> $attributes 更新属性
     *
     * @throws ValidationException 契約違反
     */
    private function assertParentUpdate(array $attributes): void
    {
        if (array_key_exists('slug', $attributes)
            && ! ArticlesParentPage::isParentSlug((string) $attributes['slug'])
        ) {
            throw ValidationException::withMessages([
                'slug' => [__('admin.errors.articles_parent_slug_immutable')],
            ]);
        }

        if (array_key_exists('page_type', $attributes)
            && (string) $attributes['page_type'] !== ArticlesParentPage::PageType
        ) {
            throw ValidationException::withMessages([
                'page_type' => [__('admin.errors.articles_parent_page_type_immutable')],
            ]);
        }

        $this->assertParentFiltersNull($attributes);
    }

    /**
     * @param array<string, mixed> $attributes 属性
     *
     * @throws ValidationException 絞り込みが付いている場合
     */
    private function assertParentFiltersNull(array $attributes): void
    {
        foreach (['filter_category_id', 'filter_tag_id'] as $key) {
            if (! array_key_exists($key, $attributes)) {
                continue;
            }

            if ($attributes[$key] !== null) {
                throw ValidationException::withMessages([
                    $key => [__('admin.errors.articles_parent_filters_forbidden')],
                ]);
            }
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

    /**
     * @param string $slug 正規化済み slug
     */
    private function isForbiddenAssignableSlug(string $slug): bool
    {
        return in_array(strtolower($slug), PublicResolveReservedSlug::forbiddenForAssignableSlug(), true);
    }
}
