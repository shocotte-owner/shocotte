<?php

declare(strict_types=1);

namespace App\Http\Resources;

use App\Domain\SiteInitialize\Dto\SiteInitializeBackupInfo;
use Illuminate\Http\Request;

/**
 * サイト初期化バックアップ
 *
 * @mixin SiteInitializeBackupInfo
 */
class SiteInitializeBackupResource extends CamelCaseJsonResource
{
    /**
     * @param  Request $request リクエスト
     * @return array{
     *     filename: string,
     *     absolute_path: string,
     *     size_bytes: int,
     *     created_at: string,
     * }
     */
    public function toArray(Request $request): array
    {
        return [
            'filename' => $this->filename,
            'absolute_path' => $this->absolutePath,
            'size_bytes' => $this->sizeBytes,
            'created_at' => $this->createdAt,
        ];
    }
}
