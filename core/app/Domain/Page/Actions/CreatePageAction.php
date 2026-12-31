<?php

declare(strict_types=1);

namespace App\Domain\Page\Actions;

use App\Domain\ActivityLog\Services\ActivityLogWriteService;
use App\Domain\FormBuilder\Services\FormPartsNormalizer;
use App\Domain\Page\Dto\AdminPageResult;
use App\Domain\Page\Services\PageWriteService;
use Illuminate\Support\Facades\DB;
use Throwable;

/** 固定ページ新規作成 */
final readonly class CreatePageAction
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
     * @param  array<string, mixed> $attributes 検証済み属性
     * @param  integer              $actorId    操作者ID
     *
     * @throws Throwable ページ作成transactionが失敗した場合.
     */
    public function execute(array $attributes, int $actorId): AdminPageResult
    {
        return DB::transaction(function () use ($attributes, $actorId): AdminPageResult {
            $result = $this->pageWrite->create(
                FormPartsNormalizer::resolveLabelsInAttributes($attributes),
            );
            $this->activityLogWrite->log('page.created', $result->page, actorId: $actorId);

            return $result;
        });
    }
}
