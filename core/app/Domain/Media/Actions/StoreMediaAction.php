<?php

declare(strict_types=1);

namespace App\Domain\Media\Actions;

use App\Domain\ActivityLog\Services\ActivityLogWriteService;
use App\Domain\Media\Dto\StoreMediaInput;
use App\Domain\Media\Exceptions\MediaDuplicateConflict;
use App\Domain\Media\Exceptions\MediaOverwriteTargetInvalid;
use App\Domain\Media\Services\MediaDuplicateCheckService;
use App\Domain\Media\Services\MediaReadService;
use App\Domain\Media\Services\MediaStorageService;
use App\Domain\Media\Services\MediaWriteService;
use App\Models\Media;
use Illuminate\Support\Facades\DB;
use Throwable;

/** メディアアップロード（ストレージ保存 + DB メタ + 操作履歴） */
final readonly class StoreMediaAction
{
    /**
     * @param  MediaStorageService        $mediaStorage     ファイル保存
     * @param  MediaWriteService          $mediaWrite       メディア書き込み
     * @param  MediaReadService           $mediaRead        メディア読取
     * @param  ActivityLogWriteService    $activityLogWrite 操作履歴書き込み
     * @param  MediaDuplicateCheckService $duplicateCheck   重複検知
     */
    public function __construct(
        private MediaStorageService $mediaStorage,
        private MediaWriteService $mediaWrite,
        private MediaReadService $mediaRead,
        private ActivityLogWriteService $activityLogWrite,
        private MediaDuplicateCheckService $duplicateCheck,
    ) {}

    /**
     * ファイル I/O は transaction 外。DB 作成と ActivityLog は同一 transaction。
     *
     * @param  StoreMediaInput $input アップロード入力
     *
     * @throws MediaDuplicateConflict      重複検知時（初回 upload）.
     * @throws MediaOverwriteTargetInvalid Overwrite 先が不正または見つからない.
     * @throws Throwable                   メディア作成transactionが失敗した場合.
     */
    public function execute(StoreMediaInput $input): Media
    {
        $contentHash = $this->mediaStorage->computeContentHash($input->localPath);

        if ($input->duplicateAction === 'overwrite') {
            return $this->overwriteExisting($input, $contentHash);
        }

        if ($input->duplicateAction === 'saveAsNew') {
            $input = new StoreMediaInput(
                localPath: $input->localPath,
                originalName: $this->duplicateCheck->allocateUniqueOriginalName($input->originalName),
                mimeType: $input->mimeType,
                size: $input->size,
                actorId: $input->actorId,
                duplicateAction: $input->duplicateAction,
                overwriteMediaId: $input->overwriteMediaId,
            );
        }

        if ($input->duplicateAction !== 'saveAsNew') {
            $match = $this->duplicateCheck->findDuplicate($input->originalName, $contentHash);
            if ($match !== null) {
                throw new MediaDuplicateConflict($match->media, $match->matchType);
            }
        }

        return $this->createNew($input, $contentHash);
    }

    /**
     * 新規メディアを作成する
     *
     * @param  StoreMediaInput $input       アップロード入力
     * @param  string          $contentHash SHA-256 ハッシュ
     *
     * @throws Throwable メディア作成transactionが失敗した場合.
     */
    private function createNew(StoreMediaInput $input, string $contentHash): Media
    {
        $path = $this->mediaStorage->storeFromLocalPath($input->localPath);

        return DB::transaction(function () use ($input, $path, $contentHash): Media {
            $media = $this->mediaWrite->create([
                'disk' => 'public',
                'path' => $path,
                'original_name' => $input->originalName,
                'mime_type' => $input->mimeType,
                'size' => $input->size,
                'content_hash' => $contentHash,
                'uploaded_by' => $input->actorId,
            ]);
            $this->activityLogWrite->log('media.created', $media, actorId: $input->actorId);

            return $media;
        });
    }

    /**
     * 既存メディアを上書きする
     *
     * @param  StoreMediaInput $input       アップロード入力
     * @param  string          $contentHash SHA-256 ハッシュ
     *
     * @throws MediaOverwriteTargetInvalid Overwrite 先が不正または見つからない.
     * @throws Throwable                   メディア更新transactionが失敗した場合.
     */
    private function overwriteExisting(StoreMediaInput $input, string $contentHash): Media
    {
        if ($input->overwriteMediaId === null) {
            throw new MediaOverwriteTargetInvalid(
                'overwriteMediaId is required for overwrite.',
            );
        }

        $media = $this->mediaRead->findById($input->overwriteMediaId);
        if ($media === null) {
            throw new MediaOverwriteTargetInvalid(
                'Overwrite target media was not found.',
            );
        }

        $this->mediaStorage->replaceAtPath($media->path, $input->localPath);

        return DB::transaction(function () use ($input, $media, $contentHash): Media {
            $updated = $this->mediaWrite->update($media, [
                'original_name' => $input->originalName,
                'mime_type' => $input->mimeType,
                'size' => $input->size,
                'content_hash' => $contentHash,
                'uploaded_by' => $input->actorId,
            ]);
            $this->activityLogWrite->log('media.updated', $updated, actorId: $input->actorId);

            return $updated;
        });
    }
}
