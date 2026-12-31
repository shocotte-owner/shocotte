<?php

declare(strict_types=1);

namespace App\Http\Resources;

use App\Models\MemberLoginHistory;
use Illuminate\Http\Request;

/**
 * 会員向けログイン履歴 1 件（接続元 IP は含めない。保存値は管理用途）
 *
 * @mixin MemberLoginHistory
 */
class MemberLoginHistoryResource extends CamelCaseJsonResource
{
    /**
     * @param  Request $request HTTP リクエスト
     * @return array{
     *     logged_in_at: string,
     *     client_summary: string,
     * }
     */
    public function toArray(Request $request): array
    {
        /** @var MemberLoginHistory $row */
        $row = $this->resource;

        return [
            'logged_in_at' => $row->logged_in_at->timezone(config('app.timezone'))->toIso8601String(),
            'client_summary' => $row->client_summary,
        ];
    }
}
