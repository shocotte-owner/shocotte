<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api;

use App\Domain\Member\Actions\ListMemberLoginHistoryAction;
use App\Http\Resources\MemberLoginHistoryResource;
use App\Models\User;
use App\Support\ApiCase;
use App\Support\AuthenticatedUser;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * 会員マイページ用ログイン履歴（GET /api/member/login-history）
 */
readonly class MemberLoginHistoryController
{
    /**
     * @param  ListMemberLoginHistoryAction $listMemberLoginHistory 履歴一覧
     */
    public function __construct(
        private ListMemberLoginHistoryAction $listMemberLoginHistory,
    ) {}

    /**
     * 新しい順に最大件数まで返す。表示 OFF のときは空配列
     *
     * @param  Request $request HTTP リクエスト
     */
    public function index(Request $request): JsonResponse
    {
        $events = $this->listMemberLoginHistory->execute(self::member($request));

        return ApiCase::json([
            'events' => MemberLoginHistoryResource::collection($events)->resolve(),
        ]);
    }

    /**
     * Middlewareが保証した会員ユーザーを返す
     *
     * @param  Request $request HTTP リクエスト
     */
    private static function member(Request $request): User
    {
        return AuthenticatedUser::require($request);
    }
}
