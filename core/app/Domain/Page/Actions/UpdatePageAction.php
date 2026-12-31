<?php

declare(strict_types=1);

namespace App\Domain\Page\Actions;

use App\Domain\ActivityLog\Services\ActivityLogWriteService;
use App\Domain\FormBuilder\Services\FormPartsNormalizer;
use App\Domain\Page\Dto\AdminPageResult;
use App\Domain\Page\Services\PageWriteService;
use App\Models\Page;
use Illuminate\Support\Facades\DB;
use Throwable;

/** 固定ページ更新 */
final readonly class UpdatePageAction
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
     * @param  Page                 $page       対象ページ
     * @param  array<string, mixed> $attributes 検証済み属性
     * @param  integer              $actorId    操作者ID
     *
     * @throws Throwable ページ更新transactionが失敗した場合.
     */
    public function execute(Page $page, array $attributes, int $actorId): AdminPageResult
    {
        return DB::transaction(function () use ($page, $attributes, $actorId): AdminPageResult {
            $result = $this->pageWrite->update(
                $page,
                FormPartsNormalizer::resolveLabelsInAttributes($attributes),
            );
            $this->activityLogWrite->log('page.updated', $result->page, actorId: $actorId);

            return $result;
        });
    }
}
