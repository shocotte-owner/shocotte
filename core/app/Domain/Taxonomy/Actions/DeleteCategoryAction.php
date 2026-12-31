<?php

declare(strict_types=1);

namespace App\Domain\Taxonomy\Actions;

use App\Domain\ActivityLog\Services\ActivityLogWriteService;
use App\Domain\Taxonomy\Services\TaxonomyWriteService;
use App\Models\Category;
use Illuminate\Support\Facades\DB;
use Throwable;

/** カテゴリ削除 */
final readonly class DeleteCategoryAction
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
     * @param  Category $category 対象カテゴリ
     * @param  integer  $actorId  操作者ID
     *
     * @throws Throwable カテゴリ削除transactionが失敗した場合.
     */
    public function execute(Category $category, int $actorId): void
    {
        DB::transaction(function () use ($category, $actorId): void {
            $this->activityLogWrite->log('category.deleted', $category, actorId: $actorId);
            $this->taxonomyWrite->deleteCategory($category);
        });
    }
}
