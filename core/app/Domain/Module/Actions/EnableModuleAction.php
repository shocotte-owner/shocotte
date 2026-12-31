<?php

declare(strict_types=1);

namespace App\Domain\Module\Actions;

use App\Domain\ActivityLog\Services\ActivityLogWriteService;
use App\Domain\Module\Dto\AdminModuleEntry;
use App\Domain\Module\Services\ModuleEnableService;

/**
 * モジュール enable（migrate + seed）
 */
final class EnableModuleAction
{
    /**
     * @param ModuleEnableService     $enable           有効化
     * @param ActivityLogWriteService $activityLogWrite 操作履歴
     */
    public function __construct(
        private ModuleEnableService $enable,
        private ActivityLogWriteService $activityLogWrite,
    ) {}

    /**
     * 指定キーを enable する
     *
     * @param string  $key     モジュールキー
     * @param integer $actorId 操作者 ID
     */
    public function execute(string $key, int $actorId): AdminModuleEntry
    {
        $entry = $this->enable->enable($key);
        $this->activityLogWrite->log('module.enabled', null, ['key' => $key], actorId: $actorId);

        return $entry;
    }
}
