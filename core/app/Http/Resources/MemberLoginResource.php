<?php

declare(strict_types=1);

namespace App\Http\Resources;

use App\Domain\Member\Dto\MemberProfileResult;
use Illuminate\Http\Request;

/**
 * 会員ログイン成功時のユーザー出力
 */
final class MemberLoginResource extends CamelCaseJsonResource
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

        return array_merge([
            'id' => $user->id,
            'name' => $user->name,
            'email' => $user->email,
            'role' => $user->role?->value,
            'can_access_backend' => $result->canAccessBackend,
            'admin_locale' => $user->admin_locale,
            'resolved_admin_locale' => $result->resolvedAdminLocale,
        ], $result->memberStatePayload);
    }
}
