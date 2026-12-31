<?php

declare(strict_types=1);

namespace App\Http\Controllers\Admin;

use App\Domain\Authorization\Actions\ManageAdminSecurityAction;
use App\Domain\Authorization\Enums\AdminSecurityOperation;
use App\Http\Requests\AdminSecurityRequest;
use App\Http\Resources\AdminSecurityResource;
use App\Support\AuthenticatedUser;
use Illuminate\Http\JsonResponse;

/** 本人のセキュリティ状態と操作を扱う Cookie 専用 API */
final readonly class AdminSecurityController
{
    /**
     * @param ManageAdminSecurityAction $action 本人用操作
     */
    public function __construct(private ManageAdminSecurityAction $action) {}

    /**
     * @param AdminSecurityRequest $request HTTP リクエスト
     */
    public function __invoke(AdminSecurityRequest $request): JsonResponse
    {
        $result = $this->action->execute(AuthenticatedUser::require($request)->id, AdminSecurityOperation::from((string) $request->route('operation')), $request->validated(), $request->ip());
        $status = $result['status'] ?? '';
        $http = match ($status) {
            'tooManyAttempts', 'resendTooSoon' => 429,
            'invalidPassword', 'invalidCode' => 422,
            'reauthRequired', 'ineligible' => 403,
            default => 200,
        };
        $body = $http === 200 ? AdminSecurityResource::make($result)->resolve() : [
            'message' => __('admin.security_errors.'.$status), 'errorCode' => $status,
        ];

        return response()->json($body, $http)->header('Cache-Control', 'no-store');
    }
}
