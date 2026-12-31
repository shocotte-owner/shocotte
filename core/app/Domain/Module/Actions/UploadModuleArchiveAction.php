<?php

declare(strict_types=1);

namespace App\Domain\Module\Actions;

use App\Domain\ActivityLog\Services\ActivityLogWriteService;
use App\Domain\Module\Dto\AdminModuleEntry;
use App\Domain\Module\Services\ModuleArchiveStoreService;
use Illuminate\Http\UploadedFile;

/**
 * モジュール zip アップロード
 */
final readonly class UploadModuleArchiveAction
{
    /**
     * @param ModuleArchiveStoreService $store            保管
     * @param ActivityLogWriteService   $activityLogWrite 操作履歴
     */
    public function __construct(
        private ModuleArchiveStoreService $store,
        private ActivityLogWriteService $activityLogWrite,
    ) {}

    /**
     * zip を検証・保管する
     *
     * @param UploadedFile $file    アップロード zip
     * @param integer      $actorId 操作者 ID
     */
    public function execute(UploadedFile $file, int $actorId): AdminModuleEntry
    {
        $entry = $this->store->storeUpload($file);
        $this->activityLogWrite->log(
            'module.archive.uploaded',
            null,
            ['key' => $entry->key],
            actorId: $actorId,
        );

        return $entry;
    }
}
