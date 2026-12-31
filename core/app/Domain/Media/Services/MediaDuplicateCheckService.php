<?php

declare(strict_types=1);

namespace App\Domain\Media\Services;

use App\Domain\Media\Dto\MediaDuplicateMatch;
use App\Models\Media;
use RuntimeException;

/**
 * メディア upload の重複検知（ファイル名・内容ハッシュ）
 */
final class MediaDuplicateCheckService
{
    /**
     * 同名または同一 content_hash の既存レコードを探す（同名を優先）
     *
     * @param  string $originalName Original file name
     * @param  string $contentHash  SHA-256 content hash
     */
    public function findDuplicate(string $originalName, string $contentHash): ?MediaDuplicateMatch
    {
        $byName = Media::query()
            ->where('original_name', $originalName)
            ->orderByDesc('id')
            ->first();

        if ($byName instanceof Media) {
            return new MediaDuplicateMatch($byName, 'name');
        }

        $byHash = Media::query()
            ->where('content_hash', $contentHash)
            ->orderByDesc('id')
            ->first();

        if ($byHash instanceof Media) {
            return new MediaDuplicateMatch($byHash, 'hash');
        }

        return null;
    }

    /**
     * 既存 original_name と衝突しない表示名を割り当てる（例: photo.png → photo (1).png）
     *
     * @param  string $originalName アップロード時のファイル名
     */
    public function allocateUniqueOriginalName(string $originalName): string
    {
        if (! Media::query()->where('original_name', $originalName)->exists()) {
            return $originalName;
        }

        $directory = pathinfo($originalName, PATHINFO_DIRNAME);
        $basename = pathinfo($originalName, PATHINFO_BASENAME);
        $stem = pathinfo($basename, PATHINFO_FILENAME);
        $extension = pathinfo($basename, PATHINFO_EXTENSION);

        for ($suffix = 1; $suffix <= 999; $suffix += 1) {
            $candidateBase = $stem.' ('.$suffix.')';
            $candidate = $extension !== ''
                ? $candidateBase.'.'.$extension
                : $candidateBase;

            if ($directory !== '' && $directory !== '.') {
                $candidate = $directory.'/'.$candidate;
            }

            if (! Media::query()->where('original_name', $candidate)->exists()) {
                return $candidate;
            }
        }

        throw new RuntimeException('Unable to allocate unique media original name.');
    }
}
