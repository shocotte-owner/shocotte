<?php

declare(strict_types=1);

namespace App\Domain\SiteInitialize\Actions;

use App\Domain\SiteInitialize\Services\SiteInitializeBackupService;

/**
 * サイト初期化バックアップ zip の絶対パス解決
 */
final readonly class ResolveSiteInitializeBackupPathAction
{
    /**
     * @param  SiteInitializeBackupService $backups バックアップ
     */
    public function __construct(private SiteInitializeBackupService $backups) {}

    /**
     * @param  string $filename Zip ファイル名
     */
    public function execute(string $filename): ?string
    {
        return $this->backups->resolveExistingZip($filename);
    }
}
