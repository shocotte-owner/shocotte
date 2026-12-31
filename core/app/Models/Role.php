<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * ロール（roles 表）
 *
 * 権限（permissions）との紐付けは rbac モジュールの Role が持つ
 *
 * @property int $id
 * @property string $slug
 * @property string $name
 * @property bool $can_access_backend
 * @property bool $is_builtin
 */
class Role extends Model
{
    protected $fillable = [
        'slug',
        'name',
        'can_access_backend',
        'is_builtin',
    ];

    /**
     * 属性のキャスト定義
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'can_access_backend' => 'boolean',
            'is_builtin' => 'boolean',
        ];
    }

    /**
     * このロールに紐づくユーザー
     *
     * @return HasMany<User, $this>
     */
    public function users(): HasMany
    {
        return $this->hasMany(User::class, 'role_id');
    }
}
