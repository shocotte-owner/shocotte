<?php

declare(strict_types=1);

namespace App\Domain\Taxonomy\Actions;

use App\Domain\ActivityLog\Services\ActivityLogWriteService;
use App\Domain\Taxonomy\Services\TaxonomySlugService;
use App\Domain\Taxonomy\Services\TaxonomyWriteService;
use App\Models\Category;
use Illuminate\Support\Facades\DB;
use Throwable;

/** カテゴリ新規作成 */
final readonly class CreateCategoryAction
{
    /**
     * @param  TaxonomyWriteService    $taxonomyWrite    タクソノミ書き込み
     * @param  TaxonomySlugService     $taxonomySlug     Slug 生成
     * @param  ActivityLogWriteService $activityLogWrite 操作履歴書き込み
     */
    public function __construct(
        private TaxonomyWriteService $taxonomyWrite,
        private TaxonomySlugService $taxonomySlug,
        private ActivityLogWriteService $activityLogWrite,
    ) {}

    /**
     * @param  array<string, mixed> $attributes 検証済み属性（slug 未指定時は name から生成）
     * @param  integer              $actorId    操作者ID
     *
     * @throws Throwable カテゴリ作成transactionが失敗した場合.
     */
    public function execute(array $attributes, int $actorId): Category
    {
        $slug = $attributes['slug'] ?? null;
        if (! is_string($slug) || $slug === '') {
            $attributes['slug'] = $this->taxonomySlug->slugFromName($attributes['name'] ?? null);
        }

        return DB::transaction(function () use ($attributes, $actorId): Category {
            $category = $this->taxonomyWrite->createCategory($attributes);
            $this->activityLogWrite->log('category.created', $category, actorId: $actorId);

            return $category;
        });
    }
}
