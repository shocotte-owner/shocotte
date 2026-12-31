<?php

declare(strict_types=1);

namespace App\Http\Resources;

use App\Domain\User\Dto\UserResourceResult;
use Illuminate\Http\Request;

/**
 * ユーザーの API 出力（唯一の正）
 *
 * /auth/me・管理ログイン・会員ログインが返すユーザー表現をここに集約する。
 * Next 側 web/src/lib/types.ts の User と 1:1 対応させる
 */
class UserResource extends CamelCaseJsonResource
{
    /**
     * ユーザー 1 件を Next の `User` 型へ整形する
     *
     * @param  Request $request HTTP リクエスト.
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        /** @var UserResourceResult $result */
        $result = $this->resource;
        $user = $result->user;

        return array_merge([
            'id' => $user->id,
            'name' => $user->name,
            'email' => $user->email,
            'role' => $user->role?->value,
            'is_superuser' => (bool) $user->is_superuser,
            'is_admin_role' => $result->isAdminRole,
            'can_access_backend' => $result->canAccessBackend,
            'admin_locale' => $user->admin_locale,
            'resolved_admin_locale' => $result->resolvedAdminLocale,
        ], $result->memberStatePayload);
    }
}
