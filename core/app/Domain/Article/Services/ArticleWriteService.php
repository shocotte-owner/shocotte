<?php

declare(strict_types=1);

namespace App\Domain\Article\Services;

use App\Domain\Article\Exceptions\ArticleOrderConflict;
use App\Domain\Article\Exceptions\ArticleSlugAlreadyInUse;
use App\Domain\Article\Exceptions\InvalidArticleTaxonomyReferences;
use App\Domain\Content\Exceptions\ContentUpdateConflict;
use App\Domain\Locale\Services\TranslatableContentService;
use App\Enums\ContentStatus;
use App\Models\Article;
use App\Models\Category;
use App\Models\Tag;
use App\Support\ContentOptimisticLock;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use Throwable;

/**
 * 記事とカテゴリ・タグ関連の永続化
 */
final class ArticleWriteService
{
    /**
     * @param TranslatableContentService $translatableContent Translatable 正規化
     */
    public function __construct(
        private TranslatableContentService $translatableContent,
    ) {}

    /**
     * 記事を作成してカテゴリ・タグを同期する
     *
     * @param  array<string, mixed> $attributes  記事属性
     * @param  list<int|string>     $categoryIds カテゴリID
     * @param  list<int|string>     $tagIds      タグID
     * @param  integer              $authorId    作成者ID
     */
    public function create(
        array $attributes,
        array $categoryIds,
        array $tagIds,
        int $authorId,
    ): Article {
        $attributes = $this->translatableContent->normalizeAttributesForStorage(
            $attributes,
            Article::translatableAttributeNames(),
        );
        $this->ensureValidInput($attributes, $categoryIds, $tagIds);

        $article = Article::query()->create([
            ...$attributes,
            'author_id' => $authorId,
        ]);
        $this->syncTaxonomies($article, $categoryIds, $tagIds);

        return $article;
    }

    /**
     * 記事を更新してカテゴリ・タグを同期する
     *
     * @param  Article              $article     対象記事
     * @param  array<string, mixed> $attributes  記事属性（updated_at 含む）
     * @param  list<int|string>     $categoryIds カテゴリID
     * @param  list<int|string>     $tagIds      タグID
     *
     * @throws ContentUpdateConflict            Wire の updatedAt が一致しない場合
     * @throws ArticleSlugAlreadyInUse          Slugが使用済みの場合
     * @throws InvalidArticleTaxonomyReferences カテゴリ・タグ参照が不正な場合
     */
    public function update(
        Article $article,
        array $attributes,
        array $categoryIds,
        array $tagIds,
    ): Article {
        $clientUpdatedAt = ContentOptimisticLock::pullClientUpdatedAt($attributes);
        $attributes = $this->translatableContent->normalizeAttributesForStorage(
            $attributes,
            Article::translatableAttributeNames(),
        );
        $this->ensureValidInput($attributes, $categoryIds, $tagIds, $article->id);

        $locked = Article::query()->whereKey($article->id)->lockForUpdate()->firstOrFail();
        ContentOptimisticLock::assertMatches($locked->updated_at, $clientUpdatedAt);
        $attributes = $this->mergeDisabledLocaleAttributes($locked, $attributes);

        $locked->update($attributes);
        $this->syncTaxonomies($locked, $categoryIds, $tagIds);

        return $locked;
    }

    /**
     * 公開多言語 OFF のとき、投稿の既存他言語を残す
     *
     * 空欄の null は主言語の空文字として残し、共有の null 消去はここでは使わない
     *
     * @param Article              $locked     ロック済みの投稿
     * @param array<string, mixed> $attributes 正規化済み属性
     * @return array<string, mixed>
     */
    private function mergeDisabledLocaleAttributes(Article $locked, array $attributes): array
    {
        foreach (Article::translatableAttributeNames() as $key) {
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

        return $attributes;
    }

    /**
     * 記事の公開状態だけを更新する
     *
     * @param  Article       $article 対象記事
     * @param  ContentStatus $status  新しい公開状態
     */
    public function changeStatus(Article $article, ContentStatus $status): Article
    {
        $article->update(['status' => $status->value]);

        return $article;
    }

    /**
     * 記事を削除する
     *
     * @param  Article $article 対象記事
     */
    public function delete(Article $article): void
    {
        $article->delete();
    }

    /**
     * 表示順を全記事 ID の順に保存する
     *
     * @param list<int> $orderedIds 先頭から順に並べた全記事 ID
     * @param string    $revision   取得時の順序 revision
     *
     * @throws ArticleOrderConflict Revision が古い場合
     * @throws ValidationException  ID が重複・欠落・未知の場合
     * @throws Throwable            永続化に失敗した場合
     */
    public function reorder(array $orderedIds, string $revision): void
    {
        DB::transaction(function () use ($orderedIds, $revision): void {
            $articles = Article::query()
                ->select(['id', 'sort_order'])
                ->orderBy('id')
                ->lockForUpdate()
                ->get();

            if (! hash_equals(ArticleDisplayOrder::revision($articles), $revision)) {
                throw new ArticleOrderConflict;
            }

            $existingIds = $articles
                ->pluck('id')
                ->map(static fn (mixed $id): int => (int) $id)
                ->sort()
                ->values()
                ->all();
            $submittedIds = array_values(array_map(
                static fn (mixed $id): int => (int) $id,
                $orderedIds,
            ));
            $submittedSet = $submittedIds;
            sort($submittedSet);

            if ($submittedSet !== $existingIds) {
                throw ValidationException::withMessages([
                    'orderedIds' => [__('admin.ui.forms.articleReorderIdsMismatch')],
                ]);
            }

            // 管理一覧の updated_at 並びを壊さない
            Article::withoutTimestamps(static function () use ($submittedIds): void {
                foreach ($submittedIds as $sortOrder => $articleId) {
                    Article::query()
                        ->whereKey($articleId)
                        ->update(['sort_order' => $sortOrder]);
                }
            });
        });
    }

    /**
     * slugとカテゴリ・タグ参照を検証する
     *
     * @param  array<string, mixed> $attributes      記事属性
     * @param  list<int|string>     $categoryIds     カテゴリID
     * @param  list<int|string>     $tagIds          タグID
     * @param  integer|null         $ignoreArticleId 更新時に除外する記事ID
     *
     * @throws ArticleSlugAlreadyInUse          Slugが使用済みの場合.
     * @throws InvalidArticleTaxonomyReferences カテゴリ・タグ参照が不正な場合.
     */
    private function ensureValidInput(
        array $attributes,
        array $categoryIds,
        array $tagIds,
        ?int $ignoreArticleId = null,
    ): void {
        if (array_key_exists('slug', $attributes)) {
            $slugQuery = Article::query()->where('slug', (string) $attributes['slug']);
            if ($ignoreArticleId !== null) {
                $slugQuery->where('id', '!=', $ignoreArticleId);
            }
            if ($slugQuery->exists()) {
                throw new ArticleSlugAlreadyInUse;
            }
        }

        $invalidFields = [
            ...$this->missingCategoryFields($categoryIds),
            ...$this->missingTagFields($tagIds),
        ];
        if ($invalidFields !== []) {
            throw new InvalidArticleTaxonomyReferences($invalidFields);
        }
    }

    /**
     * 存在しないカテゴリ入力フィールドを返す
     *
     * @param  list<int|string> $categoryIds カテゴリID
     * @return list<string>
     */
    private function missingCategoryFields(array $categoryIds): array
    {
        $existing = Category::query()
            ->whereIn('id', $categoryIds)
            ->pluck('id')
            ->map(static fn (int $id): string => (string) $id)
            ->values()
            ->all();

        return $this->missingFields('category_ids', $categoryIds, $existing);
    }

    /**
     * 存在しないタグ入力フィールドを返す
     *
     * @param  list<int|string> $tagIds タグID
     * @return list<string>
     */
    private function missingTagFields(array $tagIds): array
    {
        $existing = Tag::query()
            ->whereIn('id', $tagIds)
            ->pluck('id')
            ->map(static fn (int $id): string => (string) $id)
            ->values()
            ->all();

        return $this->missingFields('tag_ids', $tagIds, $existing);
    }

    /**
     * 存在しないIDの入力フィールドを返す
     *
     * @param  string             $key      入力キー
     * @param  list<int|string>   $ids      入力ID
     * @param  array<int, string> $existing 存在するID
     * @return list<string>
     */
    private function missingFields(string $key, array $ids, array $existing): array
    {
        $missing = [];
        foreach ($ids as $index => $id) {
            if (! in_array((string) $id, $existing, true)) {
                $missing[] = $key.'.'.$index;
            }
        }

        return $missing;
    }

    /**
     * カテゴリ・タグ関連を同期する
     *
     * @param  Article          $article     対象記事
     * @param  list<int|string> $categoryIds カテゴリID
     * @param  list<int|string> $tagIds      タグID
     */
    private function syncTaxonomies(
        Article $article,
        array $categoryIds,
        array $tagIds,
    ): void {
        $article->categories()->sync($categoryIds);
        $article->tags()->sync($tagIds);
    }
}
