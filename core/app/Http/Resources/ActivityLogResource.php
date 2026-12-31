<?php

declare(strict_types=1);

namespace App\Http\Resources;

use App\Domain\ActivityLog\Dto\ActivityLogReadResult;
use Carbon\Carbon;
use Illuminate\Http\Request;

/**
 * 操作履歴の出力（管理一覧）
 *
 * user は読み取りResultに格納された id/name だけを含める
 *
 * @mixin ActivityLogReadResult
 */
class ActivityLogResource extends CamelCaseJsonResource
{
    /**
     * 操作履歴 1 件を整形する。user は「誰が操作したか」の表示用に、読み取りServiceが計算した
     * id/name だけをネストする。
     *
     * @param  Request $request HTTP リクエスト.
     * @return array{
     *     id: int,
     *     action: string,
     *     subject_type: string|null,
     *     subject_id: int|null,
     *     created_at: Carbon|null,
     *     context: array<string, mixed>|null,
     *     user: mixed,
     * }
     */
    public function toArray(Request $request): array
    {
        $log = $this->resource->activityLog;

        return [
            'id' => $log->id,
            'action' => $log->action,
            'subject_type' => $log->subject_type,
            'subject_id' => $log->subject_id,
            'created_at' => $log->created_at,
            'context' => $log->context,
            'user' => $this->resource->userId === null
                ? null
                : [
                    'id' => $this->resource->userId,
                    'name' => $this->resource->userDisplayName,
                ],
        ];
    }
}
