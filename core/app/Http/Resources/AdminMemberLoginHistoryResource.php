<?php

declare(strict_types=1);

namespace App\Http\Resources;

use App\Models\MemberLoginHistory;
use Illuminate\Http\Request;

/**
 * 管理向けログイン履歴 1 件（接続元 IP を含む）
 *
 * @mixin MemberLoginHistory
 */
class AdminMemberLoginHistoryResource extends CamelCaseJsonResource
{
    /**
     * @param  Request $request HTTP リクエスト
     * @return array{
     *     id: int,
     *     logged_in_at: string,
     *     client_summary: string,
     *     connection_summary: string,
     * }
     */
    public function toArray(Request $request): array
    {
        /** @var MemberLoginHistory $row */
        $row = $this->resource;

        return [
            'id' => $row->id,
            'logged_in_at' => $row->logged_in_at->timezone(config('app.timezone'))->toIso8601String(),
            'client_summary' => $row->client_summary,
            'connection_summary' => $row->connection_summary,
        ];
    }
}
