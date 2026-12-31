<?php

declare(strict_types=1);

namespace App\Http\Resources;

use App\Models\Role;
use Illuminate\Http\Request;

/**
 * ユーザー作成・編集のロール候補 1 件
 *
 * @mixin Role
 */
final class AdminAssignableRoleResource extends CamelCaseJsonResource
{
    /**
     * @param  Request $request リクエスト
     * @return array{
     *     id: int,
     *     slug: string,
     *     name: string,
     *     can_access_backend: bool,
     *     is_builtin: bool,
     * }
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'slug' => $this->slug,
            'name' => $this->name,
            'can_access_backend' => (bool) $this->can_access_backend,
            'is_builtin' => (bool) $this->is_builtin,
        ];
    }
}
