<?php

declare(strict_types=1);

namespace App\Domain\Taxonomy\Actions;

use App\Domain\ActivityLog\Services\ActivityLogWriteService;
use App\Domain\Taxonomy\Services\TaxonomyWriteService;
use App\Models\Tag;
use Illuminate\Support\Facades\DB;
use Throwable;

/** タグ削除 */
final readonly class DeleteTagAction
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
     * @param  Tag     $tag     対象タグ
     * @param  integer $actorId 操作者ID
     *
     * @throws Throwable タグ削除transactionが失敗した場合.
     */
    public function execute(Tag $tag, int $actorId): void
    {
        DB::transaction(function () use ($tag, $actorId): void {
            $this->activityLogWrite->log('tag.deleted', $tag, actorId: $actorId);
            $this->taxonomyWrite->deleteTag($tag);
        });
    }
}
