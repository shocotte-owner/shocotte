<?php

declare(strict_types=1);

namespace App\Domain\SiteInitialize\Actions;

use App\Domain\SiteInitialize\Dto\SiteInitializeBackupInfo;
use App\Domain\SiteInitialize\Services\SiteInitializeBackupService;

/**
 * サイト初期化バックアップ一覧
 */
final readonly class ListSiteInitializeBackupsAction
{
    /**
     * @param  SiteInitializeBackupService $backups バックアップ
     */
    public function __construct(private SiteInitializeBackupService $backups) {}

    /**
     * @return list<SiteInitializeBackupInfo>
     */
    public function execute(): array
    {
        return $this->backups->listBackups();
    }
}
