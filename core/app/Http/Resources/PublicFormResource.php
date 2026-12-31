<?php

declare(strict_types=1);

namespace App\Http\Resources;

use App\Domain\FormBuilder\Dto\PublicFormResult;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * 公開フォーム定義の出力（page_type=form の固定ページ）
 *
 * @mixin PublicFormResult
 */
class PublicFormResource extends JsonResource
{
    /**
     * 公開フォーム（page_type=form の固定ページ）を整形する。公開エンドポイントのため内部項目
     * （status/visibility/updated_at 等）は露出させず、描画に必要な body と識別子だけに絞る。
     *
     * @param  Request $request HTTP リクエスト.
     * @return array{
     *     id: int,
     *     title: string,
     *     slug: string,
     *     body: string|null,
     *     successMessage: string,
     *     parts: list<array<string, mixed>>,
     * }
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->resource->id,
            'title' => $this->resource->title,
            'slug' => $this->resource->slug,
            'eyebrow' => $this->resource->eyebrow,
            'body' => $this->resource->body,
            'metaTitle' => $this->resource->metaTitle,
            'metaDescription' => $this->resource->metaDescription,
            'successMessage' => $this->resource->successMessage,
            'parts' => $this->resource->parts,
        ];
    }
}
