<?php

declare(strict_types=1);

namespace App\Http\Resources;

use App\Domain\Module\Dto\AdminModuleEntry;
use Illuminate\Http\Request;

/**
 * 管理 API 向けモジュール 1 件
 *
 * @mixin AdminModuleEntry
 */
final class AdminModuleResource extends CamelCaseJsonResource
{
    /**
     * @param  Request $request リクエスト
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        /** @var AdminModuleEntry $entry */
        $entry = $this->resource;

        return [
            'key' => $entry->key,
            'bundled' => $entry->bundled,
            'installed' => $entry->installed,
            'enabled' => $entry->enabled,
            'archivePath' => $entry->archivePath,
            'version' => $entry->version,
        ];
    }
}
