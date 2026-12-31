<?php

declare(strict_types=1);

namespace App\Domain\Taxonomy\Actions;

use App\Domain\ActivityLog\Services\ActivityLogWriteService;
use App\Domain\Taxonomy\Services\TaxonomyWriteService;
use App\Models\Tag;
use Illuminate\Support\Facades\DB;
use Throwable;

/** タグ更新 */
final readonly class UpdateTagAction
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
     * @param  Tag                  $tag        更新対象
     * @param  array<string, mixed> $attributes 検証済み属性
     * @param  integer              $actorId    操作者ID
     *
     * @throws Throwable タグ更新transactionが失敗した場合.
     */
    public function execute(Tag $tag, array $attributes, int $actorId): Tag
    {
        return DB::transaction(function () use ($tag, $attributes, $actorId): Tag {
            $updated = $this->taxonomyWrite->updateTag($tag, $attributes);
            $this->activityLogWrite->log('tag.updated', $updated, actorId: $actorId);

            return $updated;
        });
    }
}
