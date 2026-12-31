<?php

declare(strict_types=1);

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** 本人用セキュリティ API の公開フィールド */
class AdminSecurityResource extends JsonResource
{
    /**
     * 内部の通知指示やコードハッシュを返さない
     *
     * @param Request $request HTTP リクエスト
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        /** @var array<string, mixed> $result */
        $result = $this->resource;

        return array_intersect_key($result, array_flip([
            'status', 'enabled', 'method', 'enrolled', 'recoveryCodesRemaining', 'reauthenticated',
            'canEnroll', 'canRegenerate', 'canConfirmEmail', 'environmentBypass',
            'manualKey', 'qrSvg', 'recoveryCodes', 'maskedDestination',
        ]));
    }
}
