<?php

declare(strict_types=1);

namespace App\Domain\Module\Actions;

use App\Domain\ActivityLog\Services\ActivityLogWriteService;
use App\Domain\Module\Dto\AdminModuleEntry;
use App\Domain\Module\Services\ModuleUninstallService;

/**
 * モジュール uninstall（ソフト）
 */
final readonly class UninstallModuleAction
{
    /**
     * @param ModuleUninstallService  $uninstall        展開先削除
     * @param ActivityLogWriteService $activityLogWrite 操作履歴
     */
    public function __construct(
        private ModuleUninstallService $uninstall,
        private ActivityLogWriteService $activityLogWrite,
    ) {}

    /**
     * 指定キーを uninstall する
     *
     * @param string  $key     モジュールキー
     * @param integer $actorId 操作者 ID
     */
    public function execute(string $key, int $actorId): AdminModuleEntry
    {
        $entry = $this->uninstall->uninstall($key);
        $this->activityLogWrite->log('module.uninstalled', null, ['key' => $key], actorId: $actorId);

        return $entry;
    }
}
