<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * 会員のログイン成功 1 件（`member_login_histories`）
 *
 * `connection_summary` は管理者向けのフル IP。会員 API には載せない
 *
 * @property int $id
 * @property int $user_id
 * @property Carbon $logged_in_at
 * @property string $client_summary
 * @property string $connection_summary
 */
class MemberLoginHistory extends Model
{
    public $timestamps = false;

    /**
     * @var list<string>
     */
    protected $fillable = [
        'user_id',
        'logged_in_at',
        'client_summary',
        'connection_summary',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'logged_in_at' => 'datetime',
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
