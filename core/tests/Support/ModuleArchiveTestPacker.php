<?php

declare(strict_types=1);

namespace Tests\Support;

use FilesystemIterator;
use JsonException;
use RecursiveDirectoryIterator;
use RecursiveIteratorIterator;
use RuntimeException;
use ZipArchive;

/**
 * テストがモジュールディレクトリから署名済み zip を作る
 * 配布用の生成処理ではない
 */
final class ModuleArchiveTestPacker
{
    /**
     * @param string       $directory    モジュールディレクトリ
     * @param string       $key          モジュールキー
     * @param list<string> $dependencies 依存
     *
     * @throws JsonException Manifest JSON 生成失敗時
     */
    public static function pack(string $directory, string $key, array $dependencies): string
    {
        $temp = tempnam(sys_get_temp_dir(), 'shocotte-pack-');
        if ($temp === false) {
            throw new RuntimeException('Unable to create temp file.');
        }

        $zipPath = $temp.'.zip';
        rename($temp, $zipPath);
        self::write($zipPath, $directory, str($key)->studly()->toString(), [
            'key' => $key,
            'version' => '1.0.0',
            'minCoreVersion' => '2.0.0',
            'dependencies' => $dependencies,
        ]);

        return $zipPath;
    }

    /**
     * @param string               $zipPath          出力先
     * @param string               $moduleDirectory  モジュールディレクトリ
     * @param string               $zipDirectoryName Zip 内のディレクトリ名
     * @param array<string, mixed> $manifest         Files を除く module.json
     *
     * @throws JsonException    Manifest JSON 生成失敗時
     * @throws RuntimeException Zip を書けないとき
     */
    public static function write(
        string $zipPath,
        string $moduleDirectory,
        string $zipDirectoryName,
        array $manifest,
    ): void {
        $files = self::fileBytes($moduleDirectory, $zipDirectoryName);
        $listed = [];
        foreach ($files as $path => $bytes) {
            $listed[$path] = 'sha256:'.hash('sha256', $bytes);
        }

        ksort($listed);
        $manifest['files'] = $listed;
        $encoded = json_encode($manifest, JSON_THROW_ON_ERROR | JSON_UNESCAPED_SLASHES);
        $zip = new ZipArchive;
        if ($zip->open($zipPath, ZipArchive::CREATE | ZipArchive::OVERWRITE) !== true) {
            throw new RuntimeException('Unable to create module zip.');
        }

        try {
            $zip->addFromString('module.json', $encoded);
            foreach ($files as $path => $bytes) {
                $zip->addFromString($path, $bytes);
            }

            $zip->addFromString('signature.sig', ModuleArchiveTestSigner::sign($encoded));
        } finally {
            $zip->close();
        }
    }

    /**
     * @param string $moduleDirectory  モジュールディレクトリ
     * @param string $zipDirectoryName Zip 内のディレクトリ名
     * @return array<string, string>
     *
     * @throws RuntimeException ファイルを読めないとき
     */
    private static function fileBytes(string $moduleDirectory, string $zipDirectoryName): array
    {
        $root = new RecursiveDirectoryIterator($moduleDirectory, FilesystemIterator::SKIP_DOTS);
        $files = [];
        foreach (new RecursiveIteratorIterator($root) as $item) {
            if (! $item->isFile() || $item->isLink()) {
                continue;
            }

            $relative = substr($item->getPathname(), strlen($moduleDirectory) + 1);
            $relative = str_replace('\\', '/', $relative);
            $bytes = file_get_contents($item->getPathname());
            if (! is_string($bytes)) {
                throw new RuntimeException('Unable to read module file.');
            }

            $files[$zipDirectoryName.'/'.$relative] = $bytes;
        }

        return $files;
    }
}
