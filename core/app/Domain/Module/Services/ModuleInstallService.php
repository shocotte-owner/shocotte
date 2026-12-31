<?php

declare(strict_types=1);

namespace App\Domain\Module\Services;

use App\Domain\Module\Dto\AdminModuleEntry;
use App\Domain\Module\Dto\ModuleDirectoryPlacement;
use App\Domain\Module\Dto\ModuleManifest;
use App\Domain\Module\Exceptions\InvalidModuleArchive;
use App\Domain\Module\Exceptions\ModuleInstallStateConflict;
use App\Models\Module;
use App\Support\ModuleKey;
use Illuminate\Support\Facades\File;
use Throwable;
use ZipArchive;

/**
 * モジュール zip の app/Modules への展開
 */
final readonly class ModuleInstallService
{
    /**
     * @param ModuleArchivePathResolver     $paths           パス解決
     * @param ModuleArchiveIntegrityService $integrity       署名とファイルハッシュ
     * @param ModuleManifestValidator       $manifests       Manifest 検証
     * @param ModuleListReadService         $listRead        一覧読取
     * @param ModuleDirectoryReplacer       $replacer        退避付きディレクトリ置換
     * @param ModuleLangOverlayService      $langOverlays    翻訳オーバーレイ
     * @param ModuleDependencyGuard         $dependencyGuard 依存 installed 判定
     */
    public function __construct(
        private ModuleArchivePathResolver $paths,
        private ModuleArchiveIntegrityService $integrity,
        private ModuleManifestValidator $manifests,
        private ModuleListReadService $listRead,
        private ModuleDirectoryReplacer $replacer,
        private ModuleLangOverlayService $langOverlays,
        private ModuleDependencyGuard $dependencyGuard,
    ) {}

    /**
     * 保管 zip を展開し installed を立てる（enable は行わない）
     *
     * @param string $key モジュールキー
     *
     * @throws InvalidModuleArchive       Zip が無い・不正
     * @throws ModuleInstallStateConflict 既に installed
     * @throws Throwable                  展開後の検証・保存に失敗した場合（ディレクトリは戻す）
     */
    public function install(string $key): AdminModuleEntry
    {
        ModuleKey::assertValid($key);

        $row = Module::query()->find($key);
        if ($row === null) {
            throw new InvalidModuleArchive([
                'key' => [__('admin.ui.modules.errors.notRegisteredUploadFirst')],
            ]);
        }

        if ($row->installed) {
            throw new ModuleInstallStateConflict([
                'key' => [__('admin.ui.modules.errors.alreadyInstalled')],
            ]);
        }

        $zipPath = $this->paths->resolveArchiveAbsolutePath($key, $row->archive_path);
        if ($zipPath === null) {
            throw new InvalidModuleArchive([
                'archivePath' => [__('admin.ui.modules.errors.archiveUnavailable')],
            ]);
        }

        $verifiedCopy = $this->verifiedCopy($zipPath);
        try {
            $manifest = $this->integrity->assertAcceptable($verifiedCopy, 'archivePath');
            if ($manifest->key !== $key) {
                throw new InvalidModuleArchive([
                    'key' => [__('admin.ui.modules.errors.archiveKeyMismatch')],
                ]);
            }

            $this->dependencyGuard->assertDependenciesInstalled($manifest->dependencies);

            $placement = $this->extractZip($verifiedCopy, $key);
        } finally {
            if (is_file($verifiedCopy)) {
                unlink($verifiedCopy);
            }
        }

        try {
            $this->removeStrayRootManifest();
            $this->manifests->assertProviderExists($key);
            $this->langOverlays->publishFromModule($key);
            $this->persistInstalled($row, $manifest);
        } catch (Throwable $exception) {
            $this->rollbackPlacement($key, $placement);

            throw $exception;
        }

        $this->replacer->discardBackup($placement->backupDirectory);

        return $this->findEntry($key);
    }

    /**
     * 検証と展開で同じバイト列を使うための複製
     *
     * @param string $zipPath Zip 絶対パス
     *
     * @throws InvalidModuleArchive 複製できないとき
     */
    private function verifiedCopy(string $zipPath): string
    {
        $directory = storage_path('app/module-install-temp');
        File::ensureDirectoryExists($directory);
        $temp = tempnam($directory, 'verify-');
        if ($temp === false || ! copy($zipPath, $temp)) {
            throw new InvalidModuleArchive([
                'archivePath' => [__('admin.ui.modules.errors.unableToOpenArchive')],
            ]);
        }

        return $temp;
    }

    /**
     * @param string $zipPath Zip 絶対パス
     * @param string $key     モジュールキー
     * @return ModuleDirectoryPlacement 置換結果。退避は成功確定まで残す
     *
     * @throws InvalidModuleArchive 展開失敗時
     */
    private function extractZip(string $zipPath, string $key): ModuleDirectoryPlacement
    {
        $zip = new ZipArchive;
        if ($zip->open($zipPath) !== true) {
            throw new InvalidModuleArchive([
                'archivePath' => [__('admin.ui.modules.errors.unableToOpenArchive')],
            ]);
        }

        $tempDir = storage_path('app/module-install-temp/'.uniqid('mod-', true));
        File::ensureDirectoryExists($tempDir);

        try {
            if (! $zip->extractTo($tempDir)) {
                throw new InvalidModuleArchive([
                    'file' => [__('admin.ui.modules.errors.unableToExtractArchive')],
                ]);
            }
        } finally {
            $zip->close();
        }

        $placement = $this->moveExtractedModuleDirectory($tempDir, $key);

        return $placement;
    }

    /**
     * 一時展開したモジュールディレクトリを app/Modules へ移す
     *
     * @param string $tempDir 一時展開ディレクトリ
     * @param string $key     モジュールキー
     * @return ModuleDirectoryPlacement 置換結果
     *
     * @throws InvalidModuleArchive モジュールディレクトリが無い・置換に失敗した場合
     */
    private function moveExtractedModuleDirectory(string $tempDir, string $key): ModuleDirectoryPlacement
    {
        $directory = ModuleKey::directoryName($key);
        $source = $tempDir.DIRECTORY_SEPARATOR.$directory;
        $target = app_path('Modules/'.$directory);

        try {
            $backupDirectory = $this->replacer->replace($source, $target);
        } finally {
            if (is_dir($tempDir)) {
                File::deleteDirectory($tempDir);
            }
        }

        return new ModuleDirectoryPlacement($backupDirectory, $target);
    }

    /**
     * installed と version を保存する
     *
     * @param Module         $row      モジュール行
     * @param ModuleManifest $manifest 検証済み manifest
     */
    private function persistInstalled(Module $row, ModuleManifest $manifest): void
    {
        $row->installed = true;
        $row->version = $manifest->version;
        if ($row->archive_path === null || $row->archive_path === '') {
            $bundledRelative = $this->paths->bundledArchiveRelativePath($row->key);
            if ($bundledRelative !== null) {
                $row->archive_path = $bundledRelative;
            }
        }
        $row->save();
    }

    /**
     * 導入確定前の失敗でディレクトリを戻し、翻訳オーバーレイを外す
     *
     * @param string                   $key       モジュールキー
     * @param ModuleDirectoryPlacement $placement 置換結果
     */
    private function rollbackPlacement(string $key, ModuleDirectoryPlacement $placement): void
    {
        $this->replacer->restore($placement->backupDirectory, $placement->targetDirectory);
        $this->langOverlays->retract($key);
    }

    /**
     * 展開で残った app/Modules/module.json を削除する
     */
    private function removeStrayRootManifest(): void
    {
        $strayManifest = app_path('Modules/module.json');
        if (is_file($strayManifest)) {
            unlink($strayManifest);
        }
    }

    /**
     * @param string $key モジュールキー
     *
     * @throws InvalidModuleArchive 行が無い場合
     */
    private function findEntry(string $key): AdminModuleEntry
    {
        foreach ($this->listRead->listAll() as $entry) {
            if ($entry->key === $key) {
                return $entry;
            }
        }

        throw new InvalidModuleArchive([
            'key' => [__('admin.ui.modules.errors.rowMissingAfterInstall')],
        ]);
    }
}
