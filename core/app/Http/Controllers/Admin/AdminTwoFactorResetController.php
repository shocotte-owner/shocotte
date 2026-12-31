<?php

declare(strict_types=1);

namespace App\Http\Controllers\Admin;

use App\Domain\Authorization\Actions\NotifyAdminTwoFactorResetAction;
use App\Domain\Authorization\Actions\ResetAdminTwoFactorAction;
use App\Domain\Authorization\Actions\ShowAdminTwoFactorResetAction;
use App\Http\Requests\ResetAdminTwoFactorRequest;
use App\Http\Resources\AdminTwoFactorResetResource;
use App\Models\User;
use App\Support\AuthenticatedUser;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/** 管理ユーザー編集の独立した二段階認証リセット */
final readonly class AdminTwoFactorResetController
{
    /**
     * @param ShowAdminTwoFactorResetAction   $show   状態
     * @param ResetAdminTwoFactorAction       $reset  リセット
     * @param NotifyAdminTwoFactorResetAction $notify 通知再送
     */
    public function __construct(private ShowAdminTwoFactorResetAction $show, private ResetAdminTwoFactorAction $reset, private NotifyAdminTwoFactorResetAction $notify) {}

    /**
     * @param Request $request HTTP リクエスト
     * @param User    $user    対象
     */
    public function show(Request $request, User $user): JsonResponse
    {
        return $this->respond($this->show->execute(AuthenticatedUser::require($request)->id, $user->id));
    }

    /**
     * @param ResetAdminTwoFactorRequest $request 理由
     * @param User                       $user    対象
     */
    public function store(ResetAdminTwoFactorRequest $request, User $user): JsonResponse
    {
        return $this->respond($this->reset->execute(AuthenticatedUser::require($request)->id, $user->id, (string) $request->validated('reason'), $request->ip()));
    }

    /**
     * @param Request $request HTTP リクエスト
     * @param User    $user    対象
     */
    public function notify(Request $request, User $user): JsonResponse
    {
        return $this->respond($this->notify->execute(AuthenticatedUser::require($request)->id, $user->id, $request->ip()));
    }

    /**
     * @param array<string, mixed> $result 操作結果
     */
    private function respond(array $result): JsonResponse
    {
        $status = $result['status'] ?? '';
        $http = match ($status) {
            'tooManyAttempts' => 429,
            'reauthRequired', 'ineligible' => 403,
            default => 200,
        };
        $body = $http === 200 ? AdminTwoFactorResetResource::make($result)->resolve() : ['message' => __('admin.security_errors.'.$status), 'errorCode' => $status];

        return response()->json($body, $http)->header('Cache-Control', 'no-store');
    }
}
