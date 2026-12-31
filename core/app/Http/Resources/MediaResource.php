<?php

declare(strict_types=1);

namespace App\Http\Resources;

use App\Models\Media;
use Carbon\Carbon;
use Illuminate\Http\Request;

/**
 * メディアの出力（管理一覧・アップロード応答）
 *
 * @mixin Media
 */
class MediaResource extends CamelCaseJsonResource
{
    /**
     * @var list<array{type: string, url: string, label: string}>
     */
    private array $usedInEntries = [];

    /**
     * 利用箇所を付与する（一覧 index 用）
     *
     * @param  list<array{type: string, url: string, label: string}> $usedIn 参照先
     */
    public function withUsedIn(array $usedIn): self
    {
        $this->usedInEntries = $usedIn;

        return $this;
    }

    /**
     * メディア 1 件を整形する。path は public disk 基準の相対パス
     *
     * @param  Request $request HTTP リクエスト
     * @return array{
     *     id: int,
     *     path: string,
     *     original_name: string,
     *     mime_type: string|null,
     *     size: int,
     *     created_at: Carbon|null,
     *     in_use: bool,
     *     used_in: list<array{type: string, url: string, label: string}>,
     * }
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'path' => $this->path,
            'original_name' => $this->original_name,
            'mime_type' => $this->mime_type,
            'size' => $this->size,
            'created_at' => $this->created_at,
            'in_use' => $this->usedInEntries !== [],
            'used_in' => $this->usedInEntries,
        ];
    }
}
