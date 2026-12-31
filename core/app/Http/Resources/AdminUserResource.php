<?php

declare(strict_types=1);

namespace App\Http\Resources;

use App\Models\User;
use Illuminate\Http\Request;

/**
 * 管理: ユーザー一覧の出力
 *
 * email_verified_at は選択されているとき（会員一覧）だけ含める。
 * roleId は roles.id。role は RoleSlug。カスタム割当時のみ roleName（roles.name）
 *
 * @mixin User
 */
class AdminUserResource extends CamelCaseJsonResource
{
    /**
     * ユーザー一覧の 1 件を整形する。backend 一覧と会員一覧で同一 Resource を使うが、会員一覧だけが
     * email_verified_at を select するため、未 select 時に例外化しないよう whenHas で存在時のみ出す。
     * assignedRole は Action／Service 側で load 済みであること
     *
     * @param  Request $request HTTP リクエスト.
     * @return array{
     *     id: int,
     *     name: string|null,
     *     email: string,
     *     role: string|null,
     *     role_id: int|null,
     *     role_name: string|null,
     *     login_disabled: bool,
     *     is_superuser: bool,
     *     email_verified_at: mixed,
     * }
     */
    public function toArray(Request $request): array
    {
        $assigned = $this->relationLoaded('assignedRole') ? $this->assignedRole : null;
        $customName = $assigned !== null && ! $assigned->is_builtin
            ? $assigned->name
            : null;

        return [
            'id' => $this->id,
            'name' => $this->name,
            'email' => $this->email,
            'role' => $this->role?->value,
            'role_id' => $this->role_id !== null ? (int) $this->role_id : null,
            'role_name' => $customName,
            'login_disabled' => (bool) $this->login_disabled,
            'is_superuser' => (bool) $this->is_superuser,
            'email_verified_at' => $this->whenHas('email_verified_at'),
            'deleted_at' => $this->deleted_at,
        ];
    }
}
