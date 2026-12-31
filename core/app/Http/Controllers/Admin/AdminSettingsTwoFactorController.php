<?php

declare(strict_types=1);

namespace App\Http\Controllers\Admin;

use App\Domain\Setting\Actions\ConfirmAdminTwoFactorSettingsAction;
use App\Http\Requests\AdminSettingsTwoFactorCodeRequest;
use App\Http\Requests\AdminSettingsTwoFactorReauthRequest;
use App\Http\Requests\AdminSettingsTwoFactorStartRequest;
use App\Support\AuthenticatedUser;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * サイトの認証設定を保存する前の再認証と変更先確認
 *
 * Cookie の管理セッションだけを受け付ける。
 */
readonly class AdminSettingsTwoFactorController
{
    /**
     * @param  ConfirmAdminTwoFactorSettingsAction $confirm 保存前の確認
     */
    public function __construct(
        private ConfirmAdminTwoFactorSettingsAction $confirm,
    ) {}

    /**
     * 現在のパスワードと、必要な追加認証を確認する
     *
     * @param  AdminSettingsTwoFactorReauthRequest $request HTTP リクエスト
     */
    public function reauthenticate(AdminSettingsTwoFactorReauthRequest $request): JsonResponse
    {
        $code = $request->validated('code');

        return $this->respond($this->confirm->reauthenticate(
            AuthenticatedUser::require($request),
            $request->string('password')->toString(),
            is_string($code) ? $code : null,
            $request->ip(),
        ));
    }

    /**
     * 変更先の確認を始める
     *
     * @param  AdminSettingsTwoFactorStartRequest $request HTTP リクエスト
     */
    public function start(AdminSettingsTwoFactorStartRequest $request): JsonResponse
    {
        return $this->respond($this->confirm->start(
            AuthenticatedUser::require($request),
            $request->string('method')->toString(),
            $request->ip(),
        ));
    }

    /**
     * 変更先のコードを確認する
     *
     * @param  AdminSettingsTwoFactorCodeRequest $request HTTP リクエスト
     */
    public function confirm(AdminSettingsTwoFactorCodeRequest $request): JsonResponse
    {
        return $this->respond($this->confirm->confirm(
            AuthenticatedUser::require($request),
            $request->string('code')->toString(),
            $request->ip(),
        ));
    }

    /**
     * リカバリーコードを保存したことを記録する
     *
     * @param  Request $request HTTP リクエスト
     */
    public function acknowledge(Request $request): JsonResponse
    {
        return $this->respond($this->confirm->acknowledge(
            AuthenticatedUser::require($request),
            $request->ip(),
        ));
    }

    /**
     * 確認結果を JSON にする
     *
     * @param  array<string, mixed> $result 確認結果
     */
    private function respond(array $result): JsonResponse
    {
        $status = $result['status'] ?? '';
        $http = match ($status) {
            'tooManyAttempts' => 429,
            'invalidPassword', 'invalidCode' => 422,
            'reauthRequired', 'ineligible' => 403,
            default => 200,
        };
        if ($http === 200) {
            return response()->json($result)->header('Cache-Control', 'no-store');
        }

        return response()->json([
            'message' => __('admin.settings_validation.admin_two_factor_'.$status),
            'errorCode' => $status,
        ], $http)->header('Cache-Control', 'no-store');
    }
}
