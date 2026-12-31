<?php

declare(strict_types=1);

namespace App\Http\Controllers\Admin;

use App\Domain\Page\Actions\ClearAdminNotFoundPageAction;
use App\Domain\Page\Actions\LoadAdminNotFoundPageAction;
use App\Domain\Page\Actions\SaveAdminNotFoundPageAction;
use App\Http\Requests\NotFoundPageUpdateRequest;
use App\Http\Resources\AdminNotFoundPageResource;
use Illuminate\Http\JsonResponse;

/**
 * 管理: 404 専用ページ（設定画面から title / body のみ）
 */
readonly class NotFoundPageController
{
    /**
     * @param LoadAdminNotFoundPageAction  $loadAdminNotFoundPage  読取
     * @param SaveAdminNotFoundPageAction  $saveAdminNotFoundPage  保存
     * @param ClearAdminNotFoundPageAction $clearAdminNotFoundPage 削除
     */
    public function __construct(
        private LoadAdminNotFoundPageAction $loadAdminNotFoundPage,
        private SaveAdminNotFoundPageAction $saveAdminNotFoundPage,
        private ClearAdminNotFoundPageAction $clearAdminNotFoundPage,
    ) {}

    /**
     * 登録状態と title / body を返す
     */
    public function show(): JsonResponse
    {
        return response()->json(
            AdminNotFoundPageResource::make($this->loadAdminNotFoundPage->execute())->resolve(),
        );
    }

    /**
     * title / body を保存する
     *
     * @param NotFoundPageUpdateRequest $request HTTP リクエスト
     */
    public function update(NotFoundPageUpdateRequest $request): JsonResponse
    {
        $data = $request->validated();

        $result = $this->saveAdminNotFoundPage->execute(
            $data['title'],
            $data['body'] ?? null,
        );

        return response()->json(
            AdminNotFoundPageResource::make($result)->resolve(),
        );
    }

    /**
     * 専用行を削除して未登録に戻す
     */
    public function destroy(): JsonResponse
    {
        $this->clearAdminNotFoundPage->execute();

        return response()->json(status: 204);
    }
}
