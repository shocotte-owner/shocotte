<?php

declare(strict_types=1);

namespace App\Http\Controllers\Admin;

use App\Domain\Dashboard\Actions\LoadAdminDashboardAction;
use App\Support\ApiCase;
use App\Support\AuthenticatedUser;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * 管理: ダッシュボード集計（JSON）
 *
 * 会員数は users.manage、未読フォーム件数は inbox.view、
 * 直近更新は articles.manage／pages.manage を満たす種別だけ載せる。
 * session_login_at はセッション由来で権限と無関係
 */
readonly class DashboardController
{
    /**
     * 依存注入
     *
     * @param  LoadAdminDashboardAction $loadAdminDashboard ダッシュボード集計
     */
    public function __construct(
        private LoadAdminDashboardAction $loadAdminDashboard,
    ) {}

    /**
     * 一覧取得
     *
     * @param  Request $request HTTP リクエスト.
     */
    public function index(Request $request): JsonResponse
    {
        $result = $this->loadAdminDashboard->execute(AuthenticatedUser::require($request));

        return ApiCase::json([
            'recent_content' => $result->recentContent,
            'member_count' => $result->memberCount,
            'unread_submissions' => $result->unreadSubmissions,
            'session_login_at' => $request->session()->get('admin.session_login_at'),
        ]);
    }
}
