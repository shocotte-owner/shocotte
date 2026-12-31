<?php

declare(strict_types=1);

namespace App\Domain\ThemeImport\Services;

use App\Domain\ThemeRegistry\Services\ThemeRegistryRegenerateService;
use App\Support\LocalDirectory;
use App\Support\ThemeImportSlug;

/**
 * テーマ取込失敗時に取込成果物を取り消す
 *
 * CMS Media・操作履歴・reflect ログなど、テーマ削除と同様に残す設計のものは触らない
 */
final class ThemeImportFailureRollbackService
{
    /**
     * @param ThemeRegistryRegenerateService $registryRegenerate Theme registry 再生成
     * @param ThemeTopLayoutArchiveService   $topLayoutArchive   TOP アーカイブ
     */
    public function __construct(
        private readonly ThemeRegistryRegenerateService $registryRegenerate,
        private readonly ThemeTopLayoutArchiveService $topLayoutArchive,
    ) {}

    /**
     * 取込 slug のディスク・DB 成果物を取り消す
     *
     * @param string      $webPath Web ルート
     * @param string      $slug    取込 slug
     * @param string|null $tempDir 部品一時 dir（あれば削除）
     */
    public function rollback(string $webPath, string $slug, ?string $tempDir = null): void
    {
        ThemeImportSlug::assertValid($slug);

        $themePath = $webPath.DIRECTORY_SEPARATOR.'src'.DIRECTORY_SEPARATOR.'themes'.DIRECTORY_SEPARATOR.$slug;
        if (is_dir($themePath)) {
            LocalDirectory::removeRecursively($themePath);
        }

        $publicThemePath = $webPath.DIRECTORY_SEPARATOR.'public'.DIRECTORY_SEPARATOR.'themes'.DIRECTORY_SEPARATOR.$slug;
        if (is_dir($publicThemePath)) {
            LocalDirectory::removeRecursively($publicThemePath);
        }

        $this->topLayoutArchive->forget($slug);
        $this->registryRegenerate->run($webPath);

        if ($tempDir !== null && $tempDir !== '' && is_dir($tempDir)) {
            LocalDirectory::removeRecursively($tempDir);
        }
    }
}
