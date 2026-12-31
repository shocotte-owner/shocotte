<?php

declare(strict_types=1);

namespace App\Domain\Media\Dto;

use App\Models\Media;

/**
 * 重複検知結果
 */
final readonly class MediaDuplicateMatch
{
    /**
     * @param  Media  $media     既存メディア
     * @param  string $matchType Name or hash
     */
    public function __construct(
        public Media $media,
        public string $matchType,
    ) {}
}
