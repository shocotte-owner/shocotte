<?php

declare(strict_types=1);

namespace App\Domain\Module\Services;

use App\Support\ModuleKey;
use Illuminate\Support\Facades\File;

/**
 * モジュール zip の保管パス解決
 */
final class ModuleArchivePathResolver
{
    /**
     * storage/app 配下の zip 保管ルート（相対）
     */
    public function archiveDirectoryRelative(): string
    {
        return (string) config('shocotte.modules.archive_directory', 'modules');
    }

    /**
     * アップロード zip の storage 相対パス
     *
     * @param string $key モジュールキー
     */
    public function uploadedArchiveRelativePath(string $key): string
    {
        ModuleKey::assertValid($key);

        return $this->archiveDirectoryRelative().'/'.$key.'.zip';
    }

    /**
     * 内包モジュール zip の storage 相対パス（config）
     *
     * @param string $key モジュールキー
     */
    public function bundledArchiveRelativePath(string $key): ?string
    {
        ModuleKey::assertValid($key);

        /** @var array<string, string> $bundled */
        $bundled = config('shocotte.modules.bundled_archives', []);

        return $bundled[$key] ?? null;
    }

    /**
     * 製品同梱 zip の絶対パス（base_path/modules/bundled/{key}.zip）
     *
     * @param string $key モジュールキー
     */
    public function productBundledArchiveAbsolutePath(string $key): string
    {
        ModuleKey::assertValid($key);

        return base_path('modules/bundled/'.$key.'.zip');
    }

    /**
     * storage 相対パスを絶対パスに変換
     *
     * @param string $relativePath Storage/app 配下の相対パス
     */
    public function storageAbsolutePath(string $relativePath): string
    {
        return storage_path('app/'.$relativePath);
    }

    /**
     * モジュール行の archive_path と内包フォールバックから zip 絶対パスを解決
     *
     * @param string      $key         モジュールキー
     * @param string|null $archivePath DB の archive_path
     */
    public function resolveArchiveAbsolutePath(string $key, ?string $archivePath): ?string
    {
        ModuleKey::assertValid($key);

        if ($archivePath !== null && $archivePath !== '') {
            $absolute = $this->storageAbsolutePath($archivePath);
            if (is_file($absolute)) {
                return $absolute;
            }
        }

        $bundledRelative = $this->bundledArchiveRelativePath($key);
        if ($bundledRelative !== null) {
            $bundledAbsolute = $this->storageAbsolutePath($bundledRelative);
            if (is_file($bundledAbsolute)) {
                return $bundledAbsolute;
            }
        }

        $productAbsolute = $this->productBundledArchiveAbsolutePath($key);
        if (is_file($productAbsolute)) {
            return $productAbsolute;
        }

        return null;
    }

    /**
     * zip 保管ディレクトリを用意する
     */
    public function ensureArchiveDirectoryExists(): void
    {
        File::ensureDirectoryExists(
            $this->storageAbsolutePath($this->archiveDirectoryRelative()),
        );
    }
}
