<?php

declare(strict_types=1);

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** 他者リセットの公開フィールド。秘密鍵と保存用ハッシュは返さない */
class AdminTwoFactorResetResource extends JsonResource
{
    /**
     * @param Request $request HTTP リクエスト
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        /** @var array<string, mixed> $result */
        $result = $this->resource;

        return array_intersect_key($result, array_flip(['status', 'canReset', 'canNotify', 'enrolled', 'recoveryCode', 'recoveryExpiresAt']));
    }
}
