<?php

declare(strict_types=1);

namespace App\Http\Controllers\Admin;

use App\Domain\ThemeBuild\Actions\GetThemeReflectStatusAction;
use App\Http\Resources\ThemeReflectStatusResource;
use App\Support\ApiCase;
use Illuminate\Http\JsonResponse;

/**
 * 管理: テーマ反映状態
 */
readonly class ThemeReflectController
{
    /**
     * @param  GetThemeReflectStatusAction $status 状態取得
     */
    public function __construct(private GetThemeReflectStatusAction $status) {}

    /**
     * 現在のテーマ反映状態を返す
     */
    public function show(): JsonResponse
    {
        return ApiCase::json(
            (new ThemeReflectStatusResource($this->status->execute()))->resolve(),
        );
    }
}
