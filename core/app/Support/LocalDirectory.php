<?php

declare(strict_types=1);

namespace App\Support;

use FilesystemIterator;
use Illuminate\Support\Facades\File;
use RuntimeException;
use SplFileInfo;

/**
 * ローカルディレクトリ操作
 */
final class LocalDirectory
{
    /**
     * 除外名を除いたファイルを独立したディレクトリへコピーする
     *
     * @param string       $source        コピー元
     * @param string       $destination   コピー先
     * @param list<string> $excludedNames コピー元の直下で除外するファイル・ディレクトリ名
     *
     * @throws RuntimeException コピー失敗またはディレクトリのシンボリックリンクを検出した場合
     */
    public static function copyExcept(string $source, string $destination, array $excludedNames): void
    {
        File::ensureDirectoryExists($destination, 0700);
        /** @var SplFileInfo $entry */
        foreach (new FilesystemIterator($source) as $entry) {
            if (in_array($entry->getFilename(), $excludedNames, true)) {
                continue;
            }

            $target = $destination.DIRECTORY_SEPARATOR.$entry->getFilename();
            if ($entry->isDir()) {
                if ($entry->isLink()) {
                    throw new RuntimeException('Directory links cannot be copied into an independent directory.');
                }

                self::copyExcept($entry->getPathname(), $target, []);

                continue;
            }

            if (! $entry->isFile() || ! File::copy($entry->getPathname(), $target)) {
                throw new RuntimeException('Unable to copy a source file.');
            }

            if (! chmod($target, $entry->getPerms() & 0777)) {
                throw new RuntimeException('Unable to preserve source file permissions.');
            }
        }
    }

    /**
     * ディレクトリを再帰削除する（存在しない場合は何もしない）
     *
     * @param string $path 削除対象
     */
    public static function removeRecursively(string $path): void
    {
        if (! is_dir($path)) {
            return;
        }

        File::deleteDirectory($path);
    }
}
