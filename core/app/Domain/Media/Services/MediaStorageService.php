<?php

declare(strict_types=1);

namespace App\Domain\Media\Services;

use Illuminate\Http\File;
use Illuminate\Support\Facades\Storage;
use RuntimeException;

/**
 * メディアファイルのストレージ保存
 */
final class MediaStorageService
{
    /**
     * ローカル一時ファイルを public disk の media/ へ保存し、相対 path を返す
     *
     * @param  string $localPath 一時ファイルの絶対パス
     */
    public function storeFromLocalPath(string $localPath): string
    {
        $path = Storage::disk('public')->putFile('media', new File($localPath));

        if (! is_string($path) || $path === '') {
            throw new RuntimeException('Failed to store media file.');
        }

        return $path;
    }

    /**
     * ローカル一時ファイルの SHA-256 ハッシュを計算する
     *
     * @param  string $localPath 一時ファイルの絶対パス
     */
    public function computeContentHash(string $localPath): string
    {
        $hash = hash_file('sha256', $localPath);

        if ($hash === false) {
            throw new RuntimeException('Failed to hash media file.');
        }

        return $hash;
    }

    /**
     * 既存 path のファイル内容を置き換える
     *
     * @param  string $path      Relative path on the public disk
     * @param  string $localPath 新しい内容の一時ファイル絶対パス
     */
    public function replaceAtPath(string $path, string $localPath): void
    {
        $stored = Storage::disk('public')->putFileAs(
            dirname($path),
            new File($localPath),
            basename($path),
        );

        if (! is_string($stored) || $stored === '') {
            throw new RuntimeException('Failed to replace media file.');
        }
    }
}
