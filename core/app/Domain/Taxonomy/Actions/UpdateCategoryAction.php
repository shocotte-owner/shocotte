<?php

declare(strict_types=1);

namespace App\Domain\Taxonomy\Actions;

use App\Domain\ActivityLog\Services\ActivityLogWriteService;
use App\Domain\Taxonomy\Services\TaxonomyWriteService;
use App\Models\Category;
use Illuminate\Support\Facades\DB;
use Throwable;

/** カテゴリ更新 */
final readonly class UpdateCategoryAction
{
    /**
     * @param  TaxonomyWriteService    $taxonomyWrite    タクソノミ書き込み
     * @param  ActivityLogWriteService $activityLogWrite 操作履歴書き込み
     */
    public function __construct(
        private TaxonomyWriteService $taxonomyWrite,
        private ActivityLogWriteService $activityLogWrite,
    ) {}

    /**
     * @param  Category             $category   更新対象
     * @param  array<string, mixed> $attributes 検証済み属性
     * @param  integer              $actorId    操作者ID
     *
     * @throws Throwable カテゴリ更新transactionが失敗した場合.
     */
    public function execute(Category $category, array $attributes, int $actorId): Category
    {
        return DB::transaction(function () use ($category, $attributes, $actorId): Category {
            $updated = $this->taxonomyWrite->updateCategory($category, $attributes);
            $this->activityLogWrite->log('category.updated', $updated, actorId: $actorId);

            return $updated;
        });
    }
}
