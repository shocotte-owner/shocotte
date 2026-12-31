<?php

declare(strict_types=1);

namespace App\Domain\Module\Actions;

use App\Domain\ActivityLog\Services\ActivityLogWriteService;
use App\Domain\Module\Dto\AdminModuleEntry;
use App\Domain\Module\Services\ModuleInstallService;

/**
 * モジュール install（zip 展開のみ）
 */
final class InstallModuleAction
{
    /**
     * @param ModuleInstallService    $install          展開
     * @param ActivityLogWriteService $activityLogWrite 操作履歴
     */
    public function __construct(
        private ModuleInstallService $install,
        private ActivityLogWriteService $activityLogWrite,
    ) {}

    /**
     * 指定キーを install する
     *
     * @param string  $key     モジュールキー
     * @param integer $actorId 操作者 ID
     */
    public function execute(string $key, int $actorId): AdminModuleEntry
    {
        $entry = $this->install->install($key);
        $this->activityLogWrite->log('module.installed', null, ['key' => $key], actorId: $actorId);

        return $entry;
    }
}
