<?php

declare(strict_types=1);

namespace App\Domain\Module\Services;

use App\Domain\Module\Dto\AdminModuleEntry;
use App\Domain\Module\Exceptions\InvalidModuleArchive;
use App\Models\Module;
use App\Support\ModuleKey;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\File;

/**
 * モジュール zip の保管と DB 行更新
 */
final readonly class ModuleArchiveStoreService
{
    /**
     * @param ModuleArchivePathResolver     $paths            パス解決
     * @param ModuleArchiveIntegrityService $integrity        署名とファイルハッシュ
     * @param ModuleListReadService         $listRead         一覧読取
     * @param ModuleOuterBagDetector        $outerBagDetector 外袋検出
     */
    public function __construct(
        private ModuleArchivePathResolver $paths,
        private ModuleArchiveIntegrityService $integrity,
        private ModuleListReadService $listRead,
        private ModuleOuterBagDetector $outerBagDetector,
    ) {}

    /**
     * アップロード zip を検証・保管し modules 行を更新する
     *
     * @param UploadedFile $file アップロード zip
     *
     * @throws InvalidModuleArchive Zip が不正な場合
     */
    public function storeUpload(UploadedFile $file): AdminModuleEntry
    {
        $tempPath = $file->getRealPath();
        if ($tempPath === false) {
            throw new InvalidModuleArchive([
                'file' => [__('admin.ui.modules.errors.unableToReadUpload')],
            ]);
        }

        $this->outerBagDetector->assertNotOuterBag($tempPath);

        $manifest = $this->integrity->assertAcceptable($tempPath);
        $relativePath = $this->paths->uploadedArchiveRelativePath($manifest->key);
        $absolutePath = $this->paths->storageAbsolutePath($relativePath);

        $this->paths->ensureArchiveDirectoryExists();
        File::ensureDirectoryExists(dirname($absolutePath));

        if (! copy($tempPath, $absolutePath)) {
            throw new InvalidModuleArchive([
                'file' => [__('admin.ui.modules.errors.unableToStoreArchive')],
            ]);
        }

        $row = Module::query()->find($manifest->key);
        $bundled = $row !== null ? $row->bundled : false;

        Module::query()->updateOrCreate(
            ['key' => $manifest->key],
            [
                'bundled' => $bundled,
                'archive_path' => $relativePath,
                'version' => $manifest->version,
            ],
        );

        return $this->findEntry($manifest->key);
    }

    /**
     * 内包モジュールの archive_path を製品 zip 参照に揃える
     *
     * @param string $key モジュールキー
     */
    public function syncBundledArchivePath(string $key): void
    {
        ModuleKey::assertValid($key);

        $relative = $this->paths->bundledArchiveRelativePath($key);
        if ($relative === null) {
            return;
        }

        if (
            ! is_file($this->paths->storageAbsolutePath($relative))
            && ! is_file($this->paths->productBundledArchiveAbsolutePath($key))
        ) {
            return;
        }

        Module::query()->where('key', $key)->update([
            'archive_path' => $relative,
        ]);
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
            'key' => [__('admin.ui.modules.errors.rowMissingAfterUpload')],
        ]);
    }
}
