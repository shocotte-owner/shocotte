<?php

declare(strict_types=1);

namespace App\Http\Controllers\Admin;

use App\Domain\SiteInitialize\Actions\InitializeSiteAction;
use App\Domain\SiteInitialize\Actions\ListSiteInitializeBackupsAction;
use App\Domain\SiteInitialize\Actions\ResolveSiteInitializeBackupPathAction;
use App\Domain\SiteInitialize\Exceptions\SiteInitializeNotAllowed;
use App\Http\Requests\SiteInitializeRequest;
use App\Http\Resources\SiteInitializeBackupResource;
use App\Support\ApiCase;
use Illuminate\Http\JsonResponse;
use Symfony\Component\HttpFoundation\BinaryFileResponse;
use Symfony\Component\HttpKernel\Exception\AccessDeniedHttpException;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;

/**
 * 管理: サイト初期化（migrate:fresh --seed 相当）とバックアップ DL
 */
readonly class SiteInitializeController
{
    /**
     * @param  InitializeSiteAction                  $initialize 初期化
     * @param  ListSiteInitializeBackupsAction       $list       一覧
     * @param  ResolveSiteInitializeBackupPathAction $resolve    パス解決
     */
    public function __construct(
        private InitializeSiteAction $initialize,
        private ListSiteInitializeBackupsAction $list,
        private ResolveSiteInitializeBackupPathAction $resolve,
    ) {}

    /**
     * 保存済みバックアップ一覧
     */
    public function backups(): JsonResponse
    {
        return ApiCase::json(
            SiteInitializeBackupResource::collection($this->list->execute())->resolve(),
        );
    }

    /**
     * バックアップ zip をダウンロードする
     *
     * @param  string $filename Zip ファイル名
     */
    public function download(string $filename): BinaryFileResponse
    {
        $path = $this->resolve->execute($filename);
        if ($path === null) {
            throw new NotFoundHttpException(__('admin.errors.site_initialize_backup_not_found'));
        }

        return response()->download($path, $filename, [
            'Content-Type' => 'application/zip',
        ]);
    }

    /**
     * サイト初期化を実行する
     *
     * @param  SiteInitializeRequest $request 入力
     */
    public function store(SiteInitializeRequest $request): JsonResponse
    {
        try {
            $backup = $this->initialize->execute($request->boolean('backup'));
        } catch (SiteInitializeNotAllowed $exception) {
            throw new AccessDeniedHttpException($exception->getMessage(), $exception);
        }

        return ApiCase::json([
            'ok' => true,
            'backup' => $backup === null
                ? null
                : (new SiteInitializeBackupResource($backup))->resolve(),
        ]);
    }
}
