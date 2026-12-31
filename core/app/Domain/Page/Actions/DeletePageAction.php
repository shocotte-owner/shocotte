<?php

declare(strict_types=1);

namespace App\Domain\Page\Actions;

use App\Domain\ActivityLog\Services\ActivityLogWriteService;
use App\Domain\Page\Services\PageWriteService;
use App\Models\Page;
use Illuminate\Support\Facades\DB;
use Throwable;

/** 固定ページ削除 */
final readonly class DeletePageAction
{
    /**
     * @param  PageWriteService        $pageWrite        ページ書き込み
     * @param  ActivityLogWriteService $activityLogWrite 操作履歴書き込み
     */
    public function __construct(
        private PageWriteService $pageWrite,
        private ActivityLogWriteService $activityLogWrite,
    ) {}

    /**
     * @param  Page    $page    対象ページ
     * @param  integer $actorId 操作者ID
     *
     * @throws Throwable ページ削除transactionが失敗した場合.
     */
    public function execute(Page $page, int $actorId): void
    {
        DB::transaction(function () use ($page, $actorId): void {
            $this->activityLogWrite->log('page.deleted', $page, actorId: $actorId);
            $this->pageWrite->delete($page);
        });
    }
}
