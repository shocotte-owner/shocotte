<?php

declare(strict_types=1);

namespace App\Http\Resources;

use App\Models\FormSubmission;
use Carbon\Carbon;
use Illuminate\Http\Request;

/**
 * フォーム受信の出力（管理一覧・詳細）
 *
 * @mixin FormSubmission
 */
class FormSubmissionResource extends CamelCaseJsonResource
{
    /**
     * フォーム受信 1 件を整形する（一覧・詳細で共通）。payload は array キャスト済みの送信内容で、
     * フォームごとに項目が異なるため構造化せず任意 JSON のまま返す。viewed_at は null=未読。
     *
     * @param  Request $request HTTP リクエスト.
     * @return array{
     *     id: int,
     *     form_slug: string,
     *     payload: array<array-key, mixed>,
     *     labels: array<string, string>|null,
     *     viewed_at: string|null,
     *     created_at: Carbon|null,
     * }
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'form_slug' => $this->form_slug,
            'payload' => $this->payload,
            'labels' => $this->labels,
            'viewed_at' => $this->viewed_at,
            'created_at' => $this->created_at,
        ];
    }
}
