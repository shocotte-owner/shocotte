<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * 管理ユーザーの TOTP 資格情報
 *
 * secret は Laravel の暗号化で保存する。Wire 入力には出さない。
 *
 * @property int $id
 * @property int $user_id
 * @property string $secret
 * @property Carbon|null $confirmed_at
 * @property int|null $last_used_step
 */
class AdminTwoFactorCredential extends Model
{
    protected $fillable = [
        'user_id',
        'secret',
        'confirmed_at',
        'last_used_step',
    ];

    protected $hidden = [
        'secret',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'secret' => 'encrypted',
            'confirmed_at' => 'datetime',
            'last_used_step' => 'integer',
        ];
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
