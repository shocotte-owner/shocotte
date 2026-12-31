<?php

declare(strict_types=1);

namespace App\Domain\Media\Exceptions;

use App\Models\Media;
use RuntimeException;

/**
 * メディア upload 時に同名または同一内容の既存レコードが見つかった
 */
final class MediaDuplicateConflict extends RuntimeException
{
    /**
     * @param  Media  $duplicateOf 既存メディア
     * @param  string $matchType   Name or hash
     */
    public function __construct(
        public readonly Media $duplicateOf,
        public readonly string $matchType,
    ) {
        parent::__construct('Duplicate media detected.');
    }
}
