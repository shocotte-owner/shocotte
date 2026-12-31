<?php

declare(strict_types=1);

namespace App\Domain\Page\Services;

use App\Domain\Content\Exceptions\ContentUpdateConflict;
use App\Domain\FormBuilder\Services\AdminPageResultBuilder;
use App\Domain\FormBuilder\Services\FormPartsWireService;
use App\Domain\Locale\Services\TranslatableContentService;
use App\Domain\Page\Dto\AdminPageResult;
use App\Domain\Page\Exceptions\PageSlugAlreadyInUse;
use App\Models\Page;
use App\Support\ContentOptimisticLock;

/**
 * 固定ページの永続化
 */
final readonly class PageWriteService
{
    /**
     * @param AdminPageResultBuilder     $adminPageResult     管理固定ページResult組み立て
     * @param TranslatableContentService $translatableContent Translatable 正規化
     * @param FormPartsWireService       $formPartsWire       Form_parts Wire 変換
     * @param ArticlesListPageRules      $articlesListRules   親一覧・ハブ契約
     * @param NotFoundPageRules          $notFoundPageRules   専用 404 ページの CRUD 保護
     */
    public function __construct(
        private AdminPageResultBuilder $adminPageResult,
        private TranslatableContentService $translatableContent,
        private FormPartsWireService $formPartsWire,
        private ArticlesListPageRules $articlesListRules,
        private NotFoundPageRules $notFoundPageRules,
    ) {}

    /**
     * 固定ページを作成する
     *
     * @param  array<string, mixed> $attributes ページ属性
     */
    public function create(array $attributes): AdminPageResult
    {
        $attributes = $this->normalizeTranslatableAttributes($attributes);
        $this->notFoundPageRules->assertWritable(null, $attributes);
        $this->articlesListRules->assertWritable(null, $attributes);
        $this->ensureSlugAvailable($attributes);

        return $this->adminPageResult->build(Page::query()->create($attributes));
    }

    /**
     * 固定ページを更新する
     *
     * @param  Page                 $page       対象ページ
     * @param  array<string, mixed> $attributes ページ属性（updated_at 含む）
     *
     * @throws ContentUpdateConflict Wire の updatedAt が一致しない場合
     * @throws PageSlugAlreadyInUse  Slugが使用済みの場合
     */
    public function update(Page $page, array $attributes): AdminPageResult
    {
        $clientUpdatedAt = ContentOptimisticLock::pullClientUpdatedAt($attributes);
        $attributes = $this->normalizeTranslatableAttributes($attributes);
        $this->notFoundPageRules->assertWritable($page, $attributes);
        $this->articlesListRules->assertWritable($page, $attributes);
        $this->ensureSlugAvailable($attributes, $page->id);

        $locked = Page::query()->whereKey($page->id)->lockForUpdate()->firstOrFail();
        ContentOptimisticLock::assertMatches($locked->updated_at, $clientUpdatedAt);
        $attributes = $this->mergeDisabledLocaleAttributes($locked, $attributes);
        $locked->update($attributes);

        return $this->adminPageResult->build($locked);
    }

    /**
     * 固定ページを削除する
     *
     * @param Page $page 対象ページ
     */
    public function delete(Page $page): void
    {
        $this->notFoundPageRules->assertDeletable($page);
        $this->articlesListRules->assertDeletable($page);
        $page->delete();
    }

    /**
     * slugが利用可能か確認する
     *
     * @param  array<string, mixed> $attributes   ページ属性
     * @param  integer|null         $ignorePageId 更新時に除外するページID
     *
     * @throws PageSlugAlreadyInUse Slugが使用済みの場合.
     */
    private function ensureSlugAvailable(
        array $attributes,
        ?int $ignorePageId = null,
    ): void {
        if (! array_key_exists('slug', $attributes)) {
            return;
        }

        $query = Page::query()->where('slug', (string) $attributes['slug']);
        if ($ignorePageId !== null) {
            $query->where('id', '!=', $ignorePageId);
        }

        if ($query->exists()) {
            throw new PageSlugAlreadyInUse;
        }
    }

    /**
     * translatable 列と form_parts を保存形へ正規化する
     *
     * @param  array<string, mixed> $attributes ページ属性
     * @return array<string, mixed>
     */
    private function normalizeTranslatableAttributes(array $attributes): array
    {
        $attributes = $this->translatableContent->normalizeAttributesForStorage(
            $attributes,
            Page::translatableAttributeNames(),
        );

        if (array_key_exists('form_parts', $attributes) && is_array($attributes['form_parts'])) {
            /** @var array<int, mixed> $wireParts */
            $wireParts = $attributes['form_parts'];
            $attributes['form_parts'] = $this->formPartsWire->normalizeWireForStorage($wireParts);
        }

        return $attributes;
    }

    /**
     * 公開多言語 OFF のとき、固定ページの既存他言語を残す
     *
     * 空欄の null は主言語の空文字として残し、共有の null 消去はここでは使わない
     *
     * @param Page                 $locked     ロック済みの固定ページ
     * @param array<string, mixed> $attributes 正規化済み属性
     * @return array<string, mixed>
     *
     * @SuppressWarnings("PHPMD.CyclomaticComplexity")
     */
    private function mergeDisabledLocaleAttributes(Page $locked, array $attributes): array
    {
        foreach (Page::translatableAttributeNames() as $key) {
            if (! array_key_exists($key, $attributes)) {
                continue;
            }

            $incoming = $attributes[$key];
            $existing = $locked->getAttribute($key);
            if (! is_array($incoming) && ! $this->translatableContent->isMultilingualEnabled()) {
                $incoming = [$this->translatableContent->storagePrimaryLocale() => ''];
            }

            $attributes[$key] = $this->translatableContent->preserveExistingLocalesWhenDisabled(
                is_array($incoming) ? $incoming : null,
                is_array($existing) ? $existing : null,
            );
        }

        if (array_key_exists('form_parts', $attributes) && is_array($attributes['form_parts'])) {
            $existingParts = $locked->getAttribute('form_parts');
            /** @var list<array<string, mixed>> $incomingParts */
            $incomingParts = $attributes['form_parts'];
            $attributes['form_parts'] = $this->formPartsWire->preserveExistingLocalesWhenDisabled(
                $incomingParts,
                is_array($existingParts) ? $existingParts : null,
            );
        }

        return $attributes;
    }
}
