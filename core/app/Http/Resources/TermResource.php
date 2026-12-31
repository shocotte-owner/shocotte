<?php

declare(strict_types=1);

namespace App\Http\Resources;

use App\Models\Category;
use App\Models\Tag;
use Illuminate\Http\Request;

/**
 * カテゴリ・タグ（分類語）の出力
 *
 * @mixin Category|Tag
 */
class TermResource extends CamelCaseJsonResource
{
    /**
     * カテゴリ / タグ 1 件を整形する。両者はスキーマ（id/name/slug）もフロントの扱いも同じなので、
     * 1 つの Resource を双方で使い回して出力契約を揃える。
     *
     * @param  Request $request HTTP リクエスト.
     * @return array{
     *     id: int,
     *     name: string|array<string, string>|null,
     *     slug: string,
     * }
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'name' => $this->translatableWireValue($this->name),
            'slug' => $this->slug,
        ];
    }
}
