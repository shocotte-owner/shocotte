<?php

declare(strict_types=1);

namespace App\Domain\Media\Actions;

use App\Domain\ActivityLog\Services\ActivityLogWriteService;
use App\Domain\Media\Services\MediaWriteService;
use App\Models\Media;
use Illuminate\Support\Facades\DB;
use Throwable;

/** メディア削除（DB のみ。実ファイルは残す） */
final readonly class DeleteMediaAction
{
    /**
     * @param  MediaWriteService       $mediaWrite       メディア書き込み
     * @param  ActivityLogWriteService $activityLogWrite 操作履歴書き込み
     */
    public function __construct(
        private MediaWriteService $mediaWrite,
        private ActivityLogWriteService $activityLogWrite,
    ) {}

    /**
     * @param  Media   $media   対象メディア
     * @param  integer $actorId 操作者ID
     *
     * @throws Throwable メディア削除transactionが失敗した場合.
     */
    public function execute(Media $media, int $actorId): void
    {
        DB::transaction(function () use ($media, $actorId): void {
            $this->activityLogWrite->log('media.deleted', $media, actorId: $actorId);
            $this->mediaWrite->delete($media);
        });
    }
}
