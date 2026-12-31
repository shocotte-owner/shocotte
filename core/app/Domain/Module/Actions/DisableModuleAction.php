<?php

declare(strict_types=1);

namespace App\Domain\Module\Actions;

use App\Domain\ActivityLog\Services\ActivityLogWriteService;
use App\Domain\Module\Dto\AdminModuleEntry;
use App\Domain\Module\Services\ModuleDisableService;
use Throwable;

/**
 * モジュール disable
 */
final readonly class DisableModuleAction
{
    /**
     * @param ModuleDisableService    $disable          無効化
     * @param ActivityLogWriteService $activityLogWrite 操作履歴
     */
    public function __construct(
        private ModuleDisableService $disable,
        private ActivityLogWriteService $activityLogWrite,
    ) {}

    /**
     * 指定キーを disable する
     *
     * @param string  $key     モジュールキー
     * @param integer $actorId 操作者 ID
     *
     * @throws Throwable 無効化または操作履歴の書き込みに失敗した場合
     */
    public function execute(string $key, int $actorId): AdminModuleEntry
    {
        $entry = $this->disable->disable($key);
        $this->activityLogWrite->log('module.disabled', null, ['key' => $key], actorId: $actorId);

        return $entry;
    }
}
