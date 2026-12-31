<?php

declare(strict_types=1);

namespace App\Domain\Media\Services;

use App\Models\Media;

/**
 * メディアの永続化
 */
final class MediaWriteService
{
    /**
     * メディアメタを作成する
     *
     * @param  array<string, mixed> $attributes 属性
     */
    public function create(array $attributes): Media
    {
        return Media::query()->create($attributes);
    }

    /**
     * メディアメタを更新する
     *
     * @param  Media                $media      対象メディア
     * @param  array<string, mixed> $attributes 属性
     */
    public function update(Media $media, array $attributes): Media
    {
        $media->update($attributes);

        return $media->fresh() ?? $media;
    }

    /**
     * メディアレコードを削除する（実ファイルは残す）
     *
     * @param  Media $media 対象メディア
     */
    public function delete(Media $media): void
    {
        $media->delete();
    }
}
