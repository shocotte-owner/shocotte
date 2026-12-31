<?php

declare(strict_types=1);

namespace App\Domain\SiteInitialize\Services;

use App\Domain\SiteInitialize\Dto\SiteInitializeBackupInfo;
use Illuminate\Support\Facades\File;
use RuntimeException;
use SplFileInfo;
use ZipArchive;

/**
 * サイト初期化前バックアップ（DB SQL + 削除対象テーマ）の作成・一覧・解決
 */
final class SiteInitializeBackupService
{
    /**
     * @param DatabaseDumpToFileService         $dumper       SQL ダンプ
     * @param SiteInitializeThemeCleanupService $themeCleanup 追加テーマの zip 同梱
     */
    public function __construct(
        private DatabaseDumpToFileService $dumper,
        private SiteInitializeThemeCleanupService $themeCleanup,
    ) {}

    /**
     * バックアップディレクトリの絶対パス
     */
    public function directoryAbsolutePath(): string
    {
        $relative = (string) config('shocotte.site_initialize.backup_directory',
            'site-initialize-backups',
        );

        return storage_path('app/'.$relative);
    }

    /**
     * 現在の DB と削除対象テーマをダンプして zip 化する
     *
     * @param list<string>|null $removableThemeSlugs 削除予定テーマ（省略時は列挙）
     *
     * @throws RuntimeException ダンプまたは zip 作成に失敗した場合
     */
    public function createBackupZip(?array $removableThemeSlugs = null): SiteInitializeBackupInfo
    {
        $dir = $this->directoryAbsolutePath();
        File::ensureDirectoryExists($dir);

        $stamp = now()->format('Y-m-d_His');
        $sqlName = "shocotte-db-{$stamp}.sql";
        $zipName = "shocotte-db-{$stamp}.zip";
        $sqlPath = $dir.DIRECTORY_SEPARATOR.$sqlName;
        $zipPath = $dir.DIRECTORY_SEPARATOR.$zipName;
        $themeSlugs = $removableThemeSlugs ?? $this->themeCleanup->listRemovableSlugs();

        try {
            $this->dumper->dumpToFile($sqlPath);

            $zip = new ZipArchive;
            if ($zip->open($zipPath, ZipArchive::CREATE | ZipArchive::OVERWRITE) !== true) {
                throw new RuntimeException(__('admin.errors.backup_zip_create_failed'));
            }
            if ($zip->addFile($sqlPath, $sqlName) !== true) {
                $zip->close();
                throw new RuntimeException(__('admin.errors.backup_zip_sql_failed'));
            }
            $this->themeCleanup->appendRemovableThemesToZip($zip, $themeSlugs);
            $zip->close();
        } finally {
            if (is_file($sqlPath)) {
                @unlink($sqlPath);
            }
        }

        if (! is_file($zipPath)) {
            throw new RuntimeException(__('admin.errors.backup_zip_failed'));
        }

        $this->pruneOldBackups();

        return $this->infoFromPath($zipPath);
    }

    /**
     * 保存済みバックアップ一覧（新しい順・画面表示は直近 list_limit 件）
     *
     * @return list<SiteInitializeBackupInfo>
     */
    public function listBackups(): array
    {
        $limit = max(1, (int) config('shocotte.site_initialize.backup_list_limit', 5));

        return array_map(
            fn (SplFileInfo $file): SiteInitializeBackupInfo => $this->infoFromPath($file->getPathname()),
            array_slice($this->sortedBackupZipFiles(), 0, $limit),
        );
    }

    /**
     * ファイル名から安全に絶対パスを解決する（無ければ null）
     *
     * @param  string $filename Zip ファイル名
     */
    public function resolveExistingZip(string $filename): ?string
    {
        if (preg_match('/^shocotte-db-\d{4}-\d{2}-\d{2}_\d{6}\.zip$/', $filename) !== 1) {
            return null;
        }

        $path = $this->directoryAbsolutePath().DIRECTORY_SEPARATOR.$filename;
        if (! is_file($path)) {
            return null;
        }

        $realDir = realpath($this->directoryAbsolutePath());
        $realFile = realpath($path);
        if ($realDir === false || $realFile === false || ! str_starts_with($realFile, $realDir.DIRECTORY_SEPARATOR)) {
            return null;
        }

        return $realFile;
    }

    /**
     * 保持件数を超えた古い zip を削除する
     */
    private function pruneOldBackups(): void
    {
        $retain = max(1, (int) config('shocotte.site_initialize.backup_retain', 20));
        foreach (array_slice($this->sortedBackupZipFiles(), $retain) as $old) {
            @unlink($old->getPathname());
        }
    }

    /**
     * 新しい順のバックアップ zip（全件）
     *
     * @return list<SplFileInfo>
     */
    private function sortedBackupZipFiles(): array
    {
        $dir = $this->directoryAbsolutePath();
        if (! is_dir($dir)) {
            return [];
        }

        $zips = array_values(array_filter(
            File::files($dir),
            static fn (SplFileInfo $file): bool => str_ends_with(strtolower($file->getFilename()), '.zip')
                && preg_match('/^shocotte-db-\d{4}-\d{2}-\d{2}_\d{6}\.zip$/', $file->getFilename()) === 1,
        ));

        usort(
            $zips,
            static fn (SplFileInfo $a, SplFileInfo $b): int => $b->getMTime() <=> $a->getMTime(),
        );

        return $zips;
    }

    /**
     * @param  string $absolutePath Zip 絶対パス
     */
    private function infoFromPath(string $absolutePath): SiteInitializeBackupInfo
    {
        $filename = basename($absolutePath);
        $size = (int) filesize($absolutePath);
        $mtime = filemtime($absolutePath) ?: time();

        return new SiteInitializeBackupInfo(
            filename: $filename,
            absolutePath: $absolutePath,
            sizeBytes: $size,
            createdAt: date('c', $mtime),
        );
    }
}
