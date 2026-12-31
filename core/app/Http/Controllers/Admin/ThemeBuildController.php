<?php

declare(strict_types=1);

namespace App\Http\Controllers\Admin;

use App\Domain\ThemeBuild\Actions\RequestThemeReflectAction;
use App\Domain\ThemeBuild\Enums\ThemeReflectTrigger;
use App\Domain\ThemeBuild\Exceptions\ThemeBuildNotConfigured;
use App\Domain\ThemeBuild\Exceptions\ThemeReflectAlreadyRunning;
use App\Http\Resources\ThemeReflectStatusResource;
use App\Support\ApiCase;
use Illuminate\Http\JsonResponse;
use Symfony\Component\HttpKernel\Exception\ConflictHttpException;
use Symfony\Component\HttpKernel\Exception\UnprocessableEntityHttpException;

/**
 * 管理: 公開テーマ反映ビルド
 */
readonly class ThemeBuildController
{
    /**
     * @param  RequestThemeReflectAction $reflect 反映起動
     */
    public function __construct(private RequestThemeReflectAction $reflect) {}

    /**
     * テーマ反映をバックグラウンドで開始する
     */
    public function store(): JsonResponse
    {
        try {
            $status = $this->reflect->execute(ThemeReflectTrigger::Manual);
        } catch (ThemeReflectAlreadyRunning $exception) {
            throw new ConflictHttpException($exception->getMessage(), $exception);
        } catch (ThemeBuildNotConfigured $exception) {
            throw new UnprocessableEntityHttpException($exception->getMessage(), $exception);
        }

        return ApiCase::json(
            (new ThemeReflectStatusResource($status))->resolve(),
            202,
        );
    }
}
