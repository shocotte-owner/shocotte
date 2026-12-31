<?php

declare(strict_types=1);

namespace App\Http\Controllers\Admin;

use App\Domain\ActivityLog\Actions\ListAdminActivityCauserOptionsAction;
use App\Domain\ActivityLog\Actions\PaginateAdminActivityLogsAction;
use App\Domain\ActivityLog\Dto\ActivityLogReadResult;
use App\Domain\ActivityLog\Dto\AdminActivityListCriteria;
use App\Http\Resources\ActivityLogResource;
use App\Support\AdminListPerPage;
use App\Support\AdminListQuery;
use App\Support\ApiCase;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * 管理: 操作履歴（JSON）。許可は ability:audit.view
 */
readonly class ActivityController
{
    /**
     * 依存注入
     *
     * @param  PaginateAdminActivityLogsAction      $paginateAdminActivityLogs      操作履歴一覧.
     * @param  ListAdminActivityCauserOptionsAction $listAdminActivityCauserOptions 実行者フィルタ候補.
     */
    public function __construct(
        private PaginateAdminActivityLogsAction $paginateAdminActivityLogs,
        private ListAdminActivityCauserOptionsAction $listAdminActivityCauserOptions,
    ) {}

    /**
     * 操作履歴の一覧（ページネーション）。
     *
     * 読み取りActionが実行者を先読みし、表示名計算済みResultを返す。
     *
     * @param  Request $request HTTP リクエスト.
     */
    public function index(Request $request): JsonResponse
    {
        $logs = $this->paginateAdminActivityLogs->execute(
            self::listCriteria($request),
            AdminListPerPage::resolve($request),
        );

        $logs->through(
            fn (ActivityLogReadResult $log) => ActivityLogResource::make($log)->resolve(),
        );

        return ApiCase::json($logs);
    }

    /**
     * フィルタ用の実行者サジェスト（id / name）。q が空なら空配列
     *
     * @param Request $request HTTP リクエスト
     */
    public function causers(Request $request): JsonResponse
    {
        return ApiCase::json(
            $this->listAdminActivityCauserOptions
                ->execute(AdminListQuery::text($request, 'q'))
                ->all(),
        );
    }

    /**
     * HTTPクエリを操作履歴一覧条件へ変換する
     *
     * @param  Request $request HTTP リクエスト
     */
    private static function listCriteria(Request $request): AdminActivityListCriteria
    {
        return new AdminActivityListCriteria(
            description: AdminListQuery::text($request, 'description'),
            causer: AdminListQuery::positiveInt($request, 'causer'),
            sort: AdminListQuery::text($request, 'sort'),
            dir: AdminListQuery::dir($request),
        );
    }
}
