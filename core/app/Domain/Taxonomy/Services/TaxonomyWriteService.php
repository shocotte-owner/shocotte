<?php

declare(strict_types=1);

namespace App\Domain\Taxonomy\Services;

use App\Domain\Locale\Services\TranslatableContentService;
use App\Models\Category;
use App\Models\Tag;

/**
 * タクソノミの永続化
 */
final class TaxonomyWriteService
{
    /**
     * @param TranslatableContentService $translatableContent Translatable 正規化
     */
    public function __construct(
        private TranslatableContentService $translatableContent,
    ) {}

    /**
     * カテゴリを作成する
     *
     * @param  array<string, mixed> $attributes 属性
     */
    public function createCategory(array $attributes): Category
    {
        return Category::query()->create($attributes);
    }

    /**
     * カテゴリを更新する
     *
     * @param  Category             $category   対象
     * @param  array<string, mixed> $attributes 属性
     */
    public function updateCategory(Category $category, array $attributes): Category
    {
        $locked = Category::query()->whereKey($category->id)->lockForUpdate()->firstOrFail();
        $existing = $locked->getAttribute('name');
        $locked->update($this->mergeDisabledName(
            $attributes,
            Category::translatableAttributeNames(),
            is_array($existing) ? $existing : null,
        ));

        return $locked->refresh();
    }

    /**
     * カテゴリを削除する
     *
     * @param  Category $category 対象
     */
    public function deleteCategory(Category $category): void
    {
        $category->delete();
    }

    /**
     * タグを作成する
     *
     * @param  array<string, mixed> $attributes 属性
     */
    public function createTag(array $attributes): Tag
    {
        return Tag::query()->create($attributes);
    }

    /**
     * タグを更新する
     *
     * @param  Tag                  $tag        対象
     * @param  array<string, mixed> $attributes 属性
     */
    public function updateTag(Tag $tag, array $attributes): Tag
    {
        $locked = Tag::query()->whereKey($tag->id)->lockForUpdate()->firstOrFail();
        $existing = $locked->getAttribute('name');
        $locked->update($this->mergeDisabledName(
            $attributes,
            Tag::translatableAttributeNames(),
            is_array($existing) ? $existing : null,
        ));

        return $locked->refresh();
    }

    /**
     * タグを削除する
     *
     * @param  Tag $tag 対象
     */
    public function deleteTag(Tag $tag): void
    {
        $tag->delete();
    }

    /**
     * 公開多言語 OFF のとき、名称の既存他言語を残す
     *
     * @param array<string, mixed>       $attributes   検証済み属性
     * @param list<string>               $keys         名称として残す属性名
     * @param array<string, string>|null $existingName 保存済み名称
     * @return array<string, mixed>
     */
    private function mergeDisabledName(array $attributes, array $keys, ?array $existingName): array
    {
        $attributes = $this->translatableContent->normalizeAttributesForStorage($attributes, $keys);
        if (! array_key_exists('name', $attributes)) {
            return $attributes;
        }

        $incoming = $attributes['name'];
        $attributes['name'] = $this->translatableContent->preserveExistingLocalesWhenDisabled(
            is_array($incoming) ? $incoming : null,
            $existingName,
        );

        return $attributes;
    }
}
