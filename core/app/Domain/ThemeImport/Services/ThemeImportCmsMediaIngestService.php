<?php

declare(strict_types=1);

namespace App\Domain\ThemeImport\Services;

use App\Domain\ActivityLog\Services\ActivityLogWriteService;
use App\Domain\Media\Services\MediaStorageService;
use App\Domain\Media\Services\MediaWriteService;
use App\Models\Media;
use App\Support\ThemeImportMediaPath;
use Illuminate\Support\Facades\DB;
use RuntimeException;
use Throwable;

/**
 * テーマ取込 media を CMS メディア管理下へ取り込む
 */
final class ThemeImportCmsMediaIngestService
{
    /**
     * @param MediaStorageService     $mediaStorage     ファイル保存
     * @param MediaWriteService       $mediaWrite       メタ永続化
     * @param ActivityLogWriteService $activityLogWrite 操作履歴書き込み
     */
    public function __construct(
        private MediaStorageService $mediaStorage,
        private MediaWriteService $mediaWrite,
        private ActivityLogWriteService $activityLogWrite,
    ) {}

    /**
     * 部品 dir の media を Media 化し、相対パス → 公開 URL の対応を返す
     *
     * @param  string       $inputDir   部品一時ディレクトリ
     * @param  list<string> $mediaPaths Manifest の media 列挙
     * @param  integer      $actorId    取込実行者
     * @return array<string, string> Parts 相対パス（media/foo.png）から /storage/...
     *
     * @throws RuntimeException ファイル欠落または保存失敗.
     * @throws Throwable        DB transaction 失敗.
     */
    public function ingestFromInputDir(
        string $inputDir,
        array $mediaPaths,
        int $actorId,
    ): array {
        $urlByRelativePath = [];

        foreach ($mediaPaths as $relativePath) {
            if (! ThemeImportMediaPath::isValidRelativePath($relativePath)) {
                continue;
            }

            $absolutePath = $inputDir.DIRECTORY_SEPARATOR.str_replace(
                '/',
                DIRECTORY_SEPARATOR,
                $relativePath,
            );
            if (! is_file($absolutePath)) {
                throw new RuntimeException(
                    'Theme media file missing for CMS ingest: '.$relativePath,
                );
            }

            $media = $this->upsertMediaFromFile($absolutePath, basename($relativePath), $actorId);
            $urlByRelativePath[$relativePath] = '/storage/'.$media->path;
        }

        return $urlByRelativePath;
    }

    /**
     * 同名（original_name）があれば上書き、無ければ新規
     *
     * @param  string  $absolutePath ローカルファイル
     * @param  string  $originalName ファイル名（拡張子含む）
     * @param  integer $actorId      実行者
     *
     * @throws Throwable DB transaction 失敗.
     */
    private function upsertMediaFromFile(
        string $absolutePath,
        string $originalName,
        int $actorId,
    ): Media {
        $contentHash = $this->mediaStorage->computeContentHash($absolutePath);
        $size = filesize($absolutePath);
        if ($size === false) {
            throw new RuntimeException('Failed to read theme media size: '.$originalName);
        }

        $mimeType = mime_content_type($absolutePath);
        $mimeType = is_string($mimeType) && $mimeType !== '' ? $mimeType : null;

        $existing = Media::query()
            ->where('original_name', $originalName)
            ->orderByDesc('id')
            ->first();

        if ($existing instanceof Media) {
            $this->mediaStorage->replaceAtPath($existing->path, $absolutePath);

            return DB::transaction(function () use (
                $existing,
                $originalName,
                $mimeType,
                $size,
                $contentHash,
                $actorId,
            ): Media {
                $updated = $this->mediaWrite->update($existing, [
                    'original_name' => $originalName,
                    'mime_type' => $mimeType,
                    'size' => $size,
                    'content_hash' => $contentHash,
                    'uploaded_by' => $actorId,
                ]);
                $this->activityLogWrite->log('media.updated', $updated, actorId: $actorId);

                return $updated;
            });
        }

        $path = $this->mediaStorage->storeFromLocalPath($absolutePath);

        return DB::transaction(function () use (
            $path,
            $originalName,
            $mimeType,
            $size,
            $contentHash,
            $actorId,
        ): Media {
            $media = $this->mediaWrite->create([
                'disk' => 'public',
                'path' => $path,
                'original_name' => $originalName,
                'mime_type' => $mimeType,
                'size' => $size,
                'content_hash' => $contentHash,
                'uploaded_by' => $actorId,
            ]);
            $this->activityLogWrite->log('media.created', $media, actorId: $actorId);

            return $media;
        });
    }
}
