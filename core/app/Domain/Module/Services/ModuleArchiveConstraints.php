<?php

declare(strict_types=1);

namespace App\Domain\Module\Services;

use App\Domain\Module\Exceptions\InvalidModuleArchive;
use ZipArchive;

/**
 * モジュール zip のパスと展開サイズ
 */
final class ModuleArchiveConstraints
{
    public const int MAX_ENTRIES = 2000;

    public const int MAX_UNCOMPRESSED_BYTES = 33554432;

    public const int MAX_ENTRY_UNCOMPRESSED_BYTES = 4194304;

    public const int COMPRESSION_RATIO_FLOOR_BYTES = 1048576;

    public const int MAX_COMPRESSION_RATIO = 100;

    /**
     * 危険なパスと、展開が大きすぎる zip を拒否する
     *
     * @param ZipArchive $zip      開いたアーカイブ
     * @param string     $errorKey エラーキー
     *
     * @throws InvalidModuleArchive パスまたはサイズが上限を超えるとき
     */
    public function assertSafe(ZipArchive $zip, string $errorKey = 'file'): void
    {
        $this->assertPathsSafe($zip, $errorKey);
        $this->assertWithinSizeLimits($zip, $errorKey);
    }

    /**
     * @param ZipArchive $zip      開いたアーカイブ
     * @param string     $errorKey エラーキー
     *
     * @throws InvalidModuleArchive 危険なパスがあるとき
     */
    private function assertPathsSafe(ZipArchive $zip, string $errorKey): void
    {
        $seen = [];
        $seenFolded = [];
        $seenPrefixCasing = [];
        for ($index = 0; $index < $zip->numFiles; $index++) {
            $name = $zip->getNameIndex($index);
            if (! is_string($name) || $this->pathIsUnsafe($name) || isset($seen[$name])) {
                throw new InvalidModuleArchive([
                    $errorKey => [__('admin.ui.modules.errors.unsafeArchivePaths')],
                ]);
            }

            if ($this->entryIsSymlink($zip, $index)) {
                throw new InvalidModuleArchive([
                    $errorKey => [__('admin.ui.modules.errors.unsafeArchivePaths')],
                ]);
            }

            $this->assertCaseInsensitivePathUnique($name, $seenFolded, $seenPrefixCasing, $errorKey);

            $seen[$name] = true;
        }
    }

    /**
     * 大文字小文字を無視すると衝突するエントリ／ディレクトリ接頭辞を拒否する
     *
     * @param string                $name             Zip エントリ名
     * @param array<string, string> $seenFolded       折りたたみ後のフルパス → 初出の表記
     * @param array<string, string> $seenPrefixCasing 折りたたみ後のディレクトリ接頭辞 → 初出の表記
     * @param string                $errorKey         エラーキー
     *
     * @throws InvalidModuleArchive 大文字小文字だけが異なるパスがあるとき
     */
    private function assertCaseInsensitivePathUnique(
        string $name,
        array &$seenFolded,
        array &$seenPrefixCasing,
        string $errorKey,
    ): void {
        $folded = $this->caseFold($name);
        if (isset($seenFolded[$folded]) && $seenFolded[$folded] !== $name) {
            throw new InvalidModuleArchive([
                $errorKey => [__('admin.ui.modules.errors.caseInsensitivePathConflict')],
            ]);
        }
        $seenFolded[$folded] = $name;

        $parts = explode('/', $name);
        $prefix = '';
        $last = count($parts) - 1;
        for ($i = 0; $i < $last; $i++) {
            $prefix = $prefix === '' ? $parts[$i] : $prefix.'/'.$parts[$i];
            $foldedPrefix = $this->caseFold($prefix);
            if (isset($seenPrefixCasing[$foldedPrefix]) && $seenPrefixCasing[$foldedPrefix] !== $prefix) {
                throw new InvalidModuleArchive([
                    $errorKey => [__('admin.ui.modules.errors.caseInsensitivePathConflict')],
                ]);
            }
            $seenPrefixCasing[$foldedPrefix] = $prefix;
        }
    }

    /**
     * @param string $path Zip 内パス
     */
    private function caseFold(string $path): string
    {
        return strtolower($path);
    }

    /**
     * @param string $name Zip エントリ名
     */
    private function pathIsUnsafe(string $name): bool
    {
        if ($name === '' || str_contains($name, '\\') || str_starts_with($name, '/')) {
            return true;
        }

        foreach (explode('/', $name) as $segment) {
            if ($segment === '..' || $segment === '.') {
                return true;
            }
        }

        return false;
    }

    /**
     * @param ZipArchive $zip      開いたアーカイブ
     * @param string     $errorKey エラーキー
     *
     * @throws InvalidModuleArchive 展開サイズが上限を超えるとき
     */
    private function assertWithinSizeLimits(ZipArchive $zip, string $errorKey): void
    {
        if ($zip->numFiles > self::MAX_ENTRIES) {
            throw $this->rejected($errorKey);
        }

        $total = 0;
        for ($index = 0; $index < $zip->numFiles; $index++) {
            $stat = $zip->statIndex($index);
            if ($stat === false) {
                throw $this->rejected($errorKey);
            }

            $uncompressed = (int) $stat['size'];
            $compressed = (int) $stat['comp_size'];
            $this->assertEntrySize($uncompressed, $compressed, $errorKey);
            $total += $uncompressed;
            if ($total > self::MAX_UNCOMPRESSED_BYTES) {
                throw $this->rejected($errorKey);
            }
        }
    }

    /**
     * @param integer $uncompressed 非圧縮サイズ
     * @param integer $compressed   圧縮サイズ
     * @param string  $errorKey     エラーキー
     *
     * @throws InvalidModuleArchive 1 エントリのサイズか圧縮比が上限を超えるとき
     */
    private function assertEntrySize(int $uncompressed, int $compressed, string $errorKey): void
    {
        if ($uncompressed > self::MAX_ENTRY_UNCOMPRESSED_BYTES) {
            throw $this->rejected($errorKey);
        }

        if ($compressed < 1 || $uncompressed < self::COMPRESSION_RATIO_FLOOR_BYTES) {
            return;
        }

        if ($uncompressed >= $compressed * self::MAX_COMPRESSION_RATIO) {
            throw $this->rejected($errorKey);
        }
    }

    /**
     * @param ZipArchive $zip   開いたアーカイブ
     * @param integer    $index エントリ番号
     */
    private function entryIsSymlink(ZipArchive $zip, int $index): bool
    {
        $opsys = 0;
        $attributes = 0;
        if (! $zip->getExternalAttributesIndex($index, $opsys, $attributes)) {
            return false;
        }

        $mode = ($attributes >> 16) & 0xF000;

        return $mode === 0xA000;
    }

    /**
     * 完全性が合わないときのエラー
     *
     * @param string $errorKey エラーキー
     */
    private function rejected(string $errorKey): InvalidModuleArchive
    {
        return new InvalidModuleArchive([
            $errorKey => [__('admin.ui.modules.errors.archiveRejected')],
        ]);
    }
}
