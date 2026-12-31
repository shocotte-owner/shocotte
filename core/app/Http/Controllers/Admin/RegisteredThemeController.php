<?php

declare(strict_types=1);

namespace App\Http\Controllers\Admin;

use App\Domain\ThemeRegistry\Actions\DeleteRegisteredThemeAction;
use App\Domain\ThemeRegistry\Actions\ListRegisteredThemesAction;
use App\Domain\ThemeRegistry\Actions\ShowRegisteredThemePreviewTopAction;
use App\Domain\ThemeRegistry\Exceptions\RegisteredThemeDeletionForbidden;
use App\Domain\ThemeRegistry\Exceptions\RegisteredThemeNotFound;
use App\Domain\ThemeRegistry\Exceptions\RegisteredThemeRegistryRegenerationFailed;
use App\Domain\ThemeRegistry\Exceptions\ThemeRegistryNotConfigured;
use App\Http\Resources\RegisteredThemeResource;
use App\Support\ApiCase;
use App\Support\ThemePreviewTop;
use Illuminate\Http\JsonResponse;
use InvalidArgumentException;
use Symfony\Component\HttpFoundation\BinaryFileResponse;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;
use Symfony\Component\HttpKernel\Exception\UnprocessableEntityHttpException;

/**
 * 管理: 登録済みテーマ一覧・削除・TOP キャプチャ
 */
readonly class RegisteredThemeController
{
    /**
     * @param  ListRegisteredThemesAction          $list           一覧取得
     * @param  DeleteRegisteredThemeAction         $delete         削除
     * @param  ShowRegisteredThemePreviewTopAction $showPreviewTop TOP キャプチャ
     */
    public function __construct(
        private ListRegisteredThemesAction $list,
        private DeleteRegisteredThemeAction $delete,
        private ShowRegisteredThemePreviewTopAction $showPreviewTop,
    ) {}

    /**
     * 登録済みテーマ一覧を返す
     */
    public function index(): JsonResponse
    {
        try {
            $themes = $this->list->execute();
        } catch (ThemeRegistryNotConfigured $exception) {
            throw new UnprocessableEntityHttpException($exception->getMessage(), $exception);
        }

        return ApiCase::json([
            'themes' => RegisteredThemeResource::collection($themes)->resolve(),
        ]);
    }

    /**
     * TOP キャプチャ画像を返す
     *
     * @param  string $slug テーマ識別子
     */
    public function previewTop(string $slug): BinaryFileResponse
    {
        try {
            $path = $this->showPreviewTop->execute($slug);
        } catch (ThemeRegistryNotConfigured|InvalidArgumentException $exception) {
            throw new UnprocessableEntityHttpException($exception->getMessage(), $exception);
        } catch (RegisteredThemeNotFound $exception) {
            throw new NotFoundHttpException($exception->getMessage(), $exception);
        }

        return response()->file($path, [
            'Content-Type' => ThemePreviewTop::mimeTypeForPath($path),
            'Cache-Control' => 'private, max-age=300',
        ]);
    }

    /**
     * 登録済みテーマを削除する（物理削除 + registry 再生成）
     *
     * @param  string $slug テーマ識別子
     */
    public function destroy(string $slug): JsonResponse
    {
        try {
            $result = $this->delete->execute($slug);
        } catch (ThemeRegistryNotConfigured|RegisteredThemeDeletionForbidden|InvalidArgumentException|RegisteredThemeRegistryRegenerationFailed $exception) {
            throw new UnprocessableEntityHttpException($exception->getMessage(), $exception);
        } catch (RegisteredThemeNotFound $exception) {
            throw new NotFoundHttpException($exception->getMessage(), $exception);
        }

        return ApiCase::json([
            'activeThemeReset' => $result->activeThemeReset,
            'reflectRequested' => $result->reflectRequested,
        ]);
    }
}
