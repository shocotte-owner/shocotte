<?php

declare(strict_types=1);

namespace App\Http\Controllers\Admin;

use App\Domain\Module\Actions\DisableModuleAction;
use App\Domain\Module\Actions\EnableModuleAction;
use App\Domain\Module\Actions\InstallModuleAction;
use App\Domain\Module\Actions\ListAdminModulesAction;
use App\Domain\Module\Actions\UninstallModuleAction;
use App\Domain\Module\Actions\UploadModuleArchiveAction;
use App\Domain\Module\Exceptions\InvalidModuleArchive;
use App\Domain\Module\Exceptions\ModuleEnableFailed;
use App\Domain\Module\Exceptions\ModuleInstallStateConflict;
use App\Domain\Module\Exceptions\ModuleLifecycleStateConflict;
use App\Http\Requests\ModuleArchiveUploadRequest;
use App\Http\Resources\AdminModuleResource;
use App\Support\ApiCase;
use App\Support\AuthenticatedUser;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\UploadedFile;

/**
 * 管理: オプションモジュール
 */
readonly class ModuleController
{
    /**
     * @param ListAdminModulesAction    $list      一覧取得
     * @param UploadModuleArchiveAction $upload    Zip 保管
     * @param InstallModuleAction       $install   展開
     * @param EnableModuleAction        $enable    有効化
     * @param DisableModuleAction       $disable   無効化
     * @param UninstallModuleAction     $uninstall ソフト uninstall
     */
    public function __construct(
        private ListAdminModulesAction $list,
        private UploadModuleArchiveAction $upload,
        private InstallModuleAction $install,
        private EnableModuleAction $enable,
        private DisableModuleAction $disable,
        private UninstallModuleAction $uninstall,
    ) {}

    /**
     * モジュール一覧を返す
     */
    public function index(): JsonResponse
    {
        $modules = $this->list->execute();

        return ApiCase::json([
            'modules' => AdminModuleResource::collection($modules)->resolve(),
        ]);
    }

    /**
     * モジュール zip をアップロードして保管する
     *
     * @param ModuleArchiveUploadRequest $request アップロードリクエスト
     */
    public function upload(ModuleArchiveUploadRequest $request): JsonResponse
    {
        $file = $request->file('file');
        if (! $file instanceof UploadedFile) {
            return response()->json([
                'message' => __('admin.ui.modules.errors.noValidFile'),
                'errors' => ['file' => [__('admin.ui.modules.errors.noValidFile')]],
            ], 422);
        }

        try {
            $entry = $this->upload->execute($file, AuthenticatedUser::id($request));
        } catch (InvalidModuleArchive $exception) {
            return response()->json([
                'message' => $exception->getMessage(),
                'errors' => $exception->errors,
            ], 422);
        }

        return response()->json([
            'module' => AdminModuleResource::make($entry)->resolve(),
        ], 201);
    }

    /**
     * 保管 zip を展開する（enable は行わない）
     *
     * @param Request $request HTTP リクエスト
     * @param string  $key     モジュールキー
     */
    public function install(Request $request, string $key): JsonResponse
    {
        try {
            $entry = $this->install->execute($key, AuthenticatedUser::id($request));
        } catch (InvalidModuleArchive|ModuleInstallStateConflict $exception) {
            return response()->json([
                'message' => $exception->getMessage(),
                'errors' => $exception->errors,
            ], 422);
        }

        return ApiCase::json([
            'module' => AdminModuleResource::make($entry)->resolve(),
        ]);
    }

    /**
     * モジュールを有効化する（migrate + seed）
     *
     * @param Request $request HTTP リクエスト
     * @param string  $key     モジュールキー
     */
    public function enable(Request $request, string $key): JsonResponse
    {
        try {
            $entry = $this->enable->execute($key, AuthenticatedUser::id($request));
        } catch (InvalidModuleArchive|ModuleLifecycleStateConflict|ModuleEnableFailed $exception) {
            return response()->json([
                'message' => $exception->getMessage(),
                'errors' => $exception->errors,
            ], 422);
        }

        return ApiCase::json([
            'module' => AdminModuleResource::make($entry)->resolve(),
        ]);
    }

    /**
     * モジュールを無効化する
     *
     * @param Request $request HTTP リクエスト
     * @param string  $key     モジュールキー
     */
    public function disable(Request $request, string $key): JsonResponse
    {
        try {
            $entry = $this->disable->execute($key, AuthenticatedUser::id($request));
        } catch (InvalidModuleArchive|ModuleLifecycleStateConflict $exception) {
            return response()->json([
                'message' => $exception->getMessage(),
                'errors' => $exception->errors,
            ], 422);
        }

        return ApiCase::json([
            'module' => AdminModuleResource::make($entry)->resolve(),
        ]);
    }

    /**
     * モジュールをソフト uninstall する
     *
     * @param Request $request HTTP リクエスト
     * @param string  $key     モジュールキー
     */
    public function uninstall(Request $request, string $key): JsonResponse
    {
        try {
            $entry = $this->uninstall->execute($key, AuthenticatedUser::id($request));
        } catch (InvalidModuleArchive|ModuleLifecycleStateConflict $exception) {
            return response()->json([
                'message' => $exception->getMessage(),
                'errors' => $exception->errors,
            ], 422);
        }

        return ApiCase::json([
            'module' => AdminModuleResource::make($entry)->resolve(),
        ]);
    }
}
