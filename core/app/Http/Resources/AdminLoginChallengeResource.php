<?php

declare(strict_types=1);

namespace App\Http\Resources;

use App\Domain\Authorization\Dto\AdminLoginChallengeState;
use Illuminate\Http\Request;

/**
 * 未完了の管理ログイン要求
 *
 * ユーザー本人と能力は返さない。
 */
final class AdminLoginChallengeResource extends CamelCaseJsonResource
{
    /**
     * @param  Request $request HTTP リクエスト
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $state = $this->resource;
        if (! $state instanceof AdminLoginChallengeState) {
            return [];
        }

        $payload = [
            'status' => $state->status,
            'user' => null,
            'abilities' => [],
            'method' => $state->method,
            'expires_at' => $state->expiresAt->toIso8601String(),
            'resend_available_at' => $state->resendAvailableAt?->toIso8601String(),
            'masked_destination' => $state->maskedDestination,
            'next' => $state->next,
        ];
        if ($state->material?->manualKey !== null) {
            $payload['manual_key'] = $state->material->manualKey;
        }
        if ($state->material?->qrSvg !== null) {
            $payload['qr_svg'] = $state->material->qrSvg;
        }
        if ($state->material?->recoveryCodes !== null) {
            $payload['recovery_codes'] = $state->material->recoveryCodes;
        }

        return $payload;
    }
}
