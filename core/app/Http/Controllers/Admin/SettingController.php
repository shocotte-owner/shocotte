<?php

declare(strict_types=1);

namespace App\Http\Controllers\Admin;

use App\Domain\Setting\Actions\ListAdminSettingsAction;
use App\Domain\Setting\Actions\UpdateAdminSettingsAction;
use App\Domain\Setting\Dto\UpdateAdminSettingsInput;
use App\Domain\Setting\Exceptions\InvalidSettings;
use App\Http\Requests\SettingUpdateRequest;
use App\Http\Resources\SettingResource;
use App\Support\ApiCase;
use App\Support\AuthenticatedUser;
use Illuminate\Http\JsonResponse;
use Illuminate\Validation\ValidationException;

/**
 * 管理: サイト設定（JSON）。許可は ability:settings.manage
 */
readonly class SettingController
{
    /**
     * 依存注入
     *
     * @param ListAdminSettingsAction   $listAdminSettings   設定一覧
     * @param UpdateAdminSettingsAction $updateAdminSettings 設定更新
     */
    public function __construct(
        private ListAdminSettingsAction $listAdminSettings,
        private UpdateAdminSettingsAction $updateAdminSettings,
    ) {}

    /**
     * 設定一覧（キー順）。public/非公開を問わず管理者向けに全件返す
     */
    public function index(): JsonResponse
    {
        return ApiCase::json(SettingResource::collection($this->listAdminSettings->execute())->resolve());
    }

    /**
     * 設定の一括更新。`settings` は key=>value のマップで受け取る
     *
     * @param  SettingUpdateRequest $request HTTP リクエスト
     */
    public function update(SettingUpdateRequest $request): JsonResponse
    {
        $data = $request->validated();
        /** @var array<string, string|null> $settings */
        $settings = $data['settings'];

        try {
            $updated = $this->updateAdminSettings->execute(new UpdateAdminSettingsInput(
                settings: $settings,
                requestMemberReconsent: $request->boolean(
                    'memberRegistrationLegalRequestMemberReconsent',
                ),
                actorId: AuthenticatedUser::id($request),
                clientIp: $request->ip(),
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
