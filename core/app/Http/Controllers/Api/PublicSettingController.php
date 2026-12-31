<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api;

use App\Domain\Setting\Actions\ListPublicSettingsAction;
use App\Support\ApiCase;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * 公開してよいサイト設定だけを返す
 *
 * public_visible = true のキーに限定する（管理専用キーは載せない）
 */
readonly class PublicSettingController
{
    /**
     * 依存注入
     *
     * @param ListPublicSettingsAction $listPublicSettings 公開設定
     */
    public function __construct(private ListPublicSettingsAction $listPublicSettings) {}

    /**
     * 一覧取得
     *
     * @param Request $request HTTP リクエスト
     */
    public function index(Request $request): JsonResponse
    {
        return ApiCase::json($this->listPublicSettings->execute($request));
    }
}
