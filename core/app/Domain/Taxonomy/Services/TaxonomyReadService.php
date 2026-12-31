<?php

declare(strict_types=1);

namespace App\Domain\Taxonomy\Services;

use App\Domain\Locale\Services\TranslatableContentService;
use App\Domain\Taxonomy\Dto\AdminTaxonomyIndexResult;
use App\Models\Category;
use App\Models\Tag;
use Illuminate\Support\Collection;

/**
 * タクソノミの検索・一覧
 */
final readonly class TaxonomyReadService
{
    /**
     * @param TranslatableContentService $translatableContent Translatable 解決
     */
    public function __construct(
        private TranslatableContentService $translatableContent,
    ) {}

    /**
     * 管理画面用にカテゴリとタグを名前順で返す
     */
    public function listAdminIndex(): AdminTaxonomyIndexResult
    {
        return new AdminTaxonomyIndexResult(
            categories: $this->listCategories(),
            tags: $this->listTags(),
        );
    }

    /**
     * @return Collection<int, Category>
     */
    public function listCategories(): Collection
    {
        return Category::query()->get()
            ->sortBy(
                fn (Category $category): string => $this->translatableContent->resolvePrimaryString(
                    $category->name,
                ) ?? '',
                SORT_NATURAL,
            )
            ->values();
    }

    /**
     * @return Collection<int, Tag>
     */
    public function listTags(): Collection
    {
        return Tag::query()->get()
            ->sortBy(
                fn (Tag $tag): string => $this->translatableContent->resolvePrimaryString(
                    $tag->name,
                ) ?? '',
                SORT_NATURAL,
            )
            ->values();
    }
}
