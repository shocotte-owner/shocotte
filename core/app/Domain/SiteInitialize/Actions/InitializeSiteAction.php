<?php

declare(strict_types=1);

namespace App\Domain\SiteInitialize\Actions;

use App\Domain\SiteInitialize\Dto\SiteInitializeBackupInfo;
use App\Domain\SiteInitialize\Services\SiteInitializeService;

/**
 * サイト初期化の実行
 */
final readonly class InitializeSiteAction
{
    /**
     * @param  SiteInitializeService $service 初期化サービス
     */
    public function __construct(private SiteInitializeService $service) {}

    /**
     * @param  boolean $withBackup バックアップを取るか
     */
    public function execute(bool $withBackup): ?SiteInitializeBackupInfo
    {
        return $this->service->run($withBackup);
    }
}
