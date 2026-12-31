<?php

declare(strict_types=1);

namespace App\Http\Controllers\Admin;

use App\Domain\Setting\Actions\ListAdminTopSettingsAction;
use App\Domain\Setting\Actions\UpdateAdminTopSettingsAction;
use App\Domain\Setting\Dto\UpdateAdminSettingsInput;
use App\Domain\Setting\Exceptions\InvalidSettings;
use App\Http\Requests\SettingUpdateRequest;
use App\Http\Resources\SettingResource;
use App\Support\ApiCase;
use App\Support\AuthenticatedUser;
use Illuminate\Http\JsonResponse;
use Illuminate\Validation\ValidationException;

/**
 * 管理: TOP ページ設定（JSON）。許可は ability:top.manage
 */
readonly class TopSettingController
{
    /**
     * 依存注入
     *
     * @param ListAdminTopSettingsAction   $listAdminTopSettings   TOP 設定一覧
     * @param UpdateAdminTopSettingsAction $updateAdminTopSettings TOP 設定更新
     */
    public function __construct(
        private ListAdminTopSettingsAction $listAdminTopSettings,
        private UpdateAdminTopSettingsAction $updateAdminTopSettings,
    ) {}

    /**
     * TOP 設定一覧
     */
    public function index(): JsonResponse
    {
        return ApiCase::json(
            SettingResource::collection($this->listAdminTopSettings->execute())->resolve(),
        );
    }

    /**
     * TOP 設定の更新。`settings` は key=>value のマップ（TOP キーのみ）
     *
     * @param  SettingUpdateRequest $request HTTP リクエスト
     */
    public function update(SettingUpdateRequest $request): JsonResponse
    {
        $data = $request->validated();
        /** @var array<string, string|null> $settings */
        $settings = $data['settings'];

        try {
            $updated = $this->updateAdminTopSettings->execute(new UpdateAdminSettingsInput(
                settings: $settings,
                requestMemberReconsent: false,
                actorId: AuthenticatedUser::id($request),
            ));
        } catch (InvalidSettings $exception) {
            $errors = [];
            foreach ($exception->errors as $key => $messages) {
                $errors["settings.{$key}"] = $messages;
            }

            throw ValidationException::withMessages($errors);
        }

        return ApiCase::json(SettingResource::collection($updated)->resolve());
    }
}
