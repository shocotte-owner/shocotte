<?php

declare(strict_types=1);

namespace Database\Seeders\Demo;

use App\Domain\ActivityLog\Services\ActivityLogWriteService;
use App\Domain\Media\Services\MediaStorageService;
use App\Domain\Media\Services\MediaWriteService;
use App\Models\Media;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use RuntimeException;
use Throwable;

/**
 * journal Demo 用画像を CMS Media へ載せる
 */
final class JournalThemeDemoMedia
{
    /** @var array<string, string> キー => fixture ファイル名 */
    public const array FIXTURES = [
        'top-masthead' => 'top-masthead.jpg',
        'interview' => 'article-interview.jpg',
        'photo-essay' => 'article-photo-essay.jpg',
    ];

    /**
     * キー → 公開 URL（/storage/...）
     *
     * @param  integer|null $actorId 実行者
     * @return array<string, string>
     *
     * @throws RuntimeException フィクスチャ欠落または保存失敗
     * @throws Throwable        DB transaction 失敗
     */
    public static function ensureStorageUrls(?int $actorId = null): array
    {
        $urls = [];
        foreach (self::FIXTURES as $key => $filename) {
            $urls[$key] = self::ensureStorageUrl($filename, $actorId);
        }

        return $urls;
    }

    /**
     * @param  string       $filename Fixture ファイル名
     * @param  integer|null $actorId  実行者
     *
     * @throws RuntimeException フィクスチャ欠落または保存失敗
     * @throws Throwable        DB transaction 失敗
     */
    private static function ensureStorageUrl(string $filename, ?int $actorId): string
    {
        $fixturePath = database_path('seeders/Demo/fixtures/journal/'.$filename);
        if (! is_file($fixturePath)) {
            throw new RuntimeException('Journal demo media fixture missing: '.$fixturePath);
        }

        $resolvedActorId = self::resolveActorId($actorId);
        $mediaStorage = app(MediaStorageService::class);
        $mediaWrite = app(MediaWriteService::class);
        $activityLogWrite = app(ActivityLogWriteService::class);

        $contentHash = $mediaStorage->computeContentHash($fixturePath);
        $size = filesize($fixturePath);
        if ($size === false) {
            throw new RuntimeException('Failed to read journal demo media size: '.$filename);
        }

        $mimeType = mime_content_type($fixturePath);
        $mimeType = is_string($mimeType) && $mimeType !== '' ? $mimeType : 'image/jpeg';
        $originalName = 'journal-'.$filename;

        $existing = Media::query()
            ->where('original_name', $originalName)
            ->orderByDesc('id')
            ->first();

        if ($existing instanceof Media) {
            $mediaStorage->replaceAtPath($existing->path, $fixturePath);

            $updated = DB::transaction(function () use (
                $existing,
                $mediaWrite,
                $activityLogWrite,
                $mimeType,
                $size,
                $contentHash,
                $resolvedActorId,
                $originalName,
            ): Media {
                $media = $mediaWrite->update($existing, [
                    'original_name' => $originalName,
                    'mime_type' => $mimeType,
                    'size' => $size,
                    'content_hash' => $contentHash,
                    'uploaded_by' => $resolvedActorId,
                ]);
                if ($resolvedActorId !== null) {
                    $activityLogWrite->log('media.updated', $media, actorId: $resolvedActorId);
                }

                return $media;
            });

            return '/storage/'.$updated->path;
        }

        $path = $mediaStorage->storeFromLocalPath($fixturePath);

        $created = DB::transaction(function () use (
            $path,
            $mediaWrite,
            $activityLogWrite,
            $mimeType,
            $size,
            $contentHash,
            $resolvedActorId,
            $originalName,
        ): Media {
            $media = $mediaWrite->create([
                'disk' => 'public',
                'path' => $path,
                'original_name' => $originalName,
                'mime_type' => $mimeType,
                'size' => $size,
                'content_hash' => $contentHash,
                'uploaded_by' => $resolvedActorId,
            ]);
            if ($resolvedActorId !== null) {
                $activityLogWrite->log('media.created', $media, actorId: $resolvedActorId);
            }

            return $media;
        });

        return '/storage/'.$created->path;
    }

    /**
     * @param  integer|null $actorId 候補
     */
    private static function resolveActorId(?int $actorId): ?int
    {
        if ($actorId !== null && $actorId > 0 && User::query()->whereKey($actorId)->exists()) {
            return $actorId;
        }

        $fallback = User::query()->orderBy('id')->value('id');

        return is_int($fallback) || (is_numeric($fallback) && (int) $fallback > 0)
            ? (int) $fallback
            : null;
    }
}
