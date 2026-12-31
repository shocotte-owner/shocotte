<?php

declare(strict_types=1);

namespace App\Http\Resources;

use App\Domain\ThemeRegistry\Dto\RegisteredThemeEntry;
use Illuminate\Http\Request;

/**
 * 登録済みテーマ 1 件 API リソース
 *
 * @mixin RegisteredThemeEntry
 */
final class RegisteredThemeResource extends CamelCaseJsonResource
{
    /**
     * @param  Request $request リクエスト
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        /** @var RegisteredThemeEntry $entry */
        $entry = $this->resource;

        return [
            'slug' => $entry->slug,
            'name' => $entry->name,
            'description' => $entry->description,
            'coversMember' => $entry->coversMember,
            'coversEc' => $entry->coversEc,
            'version' => $entry->version,
            'origin' => $entry->origin,
            'previewTopUrl' => $entry->previewTopUrl,
        ];
    }
}
