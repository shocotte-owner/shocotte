<?php

declare(strict_types=1);

namespace App\Http\Resources;

use App\Domain\Member\Dto\MemberProfileResult;
use Illuminate\Http\Request;

/**
 * 会員プロフィール出力
 */
final class MemberProfileResource extends CamelCaseJsonResource
{
    /**
     * @param  Request $request HTTP リクエスト
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        /** @var MemberProfileResult $result */
        $result = $this->resource;
        $user = $result->user;

        $payload = [
            'id' => $user->id,
            'name' => $user->name,
            'email' => $user->email,
            'role' => $user->role?->value,
            'can_access_backend' => $result->canAccessBackend,
            'member_registration_legal_reconsent_required' => $result->reconsentRequired,
        ];

        if ($result->reconsentRequired) {
            $payload['member_registration_legal_mandated_version'] = $result->mandatedVersion;
        }

        return $payload;
    }
}
