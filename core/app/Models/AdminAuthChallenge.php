<?php

declare(strict_types=1);

namespace App\Models;

use App\Domain\Authorization\Enums\AdminAuthChallengeType;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * 管理認証の未完了要求と、スーパーユーザ発行の復旧要求
 *
 * コード本文と TOTP 秘密鍵の平文は置かない。
 *
 * @property int $id
 * @property int $user_id
 * @property AdminAuthChallengeType $type
 * @property string|null $session_id
 * @property int $admin_auth_version
 * @property int $settings_version
 * @property string|null $credentials_fingerprint
 * @property string|null $destination_hash
 * @property Carbon|null $expires_at
 * @property int $failed_attempts
 * @property int $send_count
 * @property Carbon|null $last_sent_at
 * @property Carbon|null $verified_at
 * @property Carbon|null $consumed_at
 * @property string|null $pending_secret
 * @property string|null $code_hmac
 * @property string|null $hmac_key_id
 * @property string|null $recovery_code_hash
 */
class AdminAuthChallenge extends Model
{
    protected $fillable = [
        'user_id',
        'type',
        'session_id',
        'admin_auth_version',
        'settings_version',
        'credentials_fingerprint',
        'destination_hash',
        'expires_at',
        'failed_attempts',
        'send_count',
        'last_sent_at',
        'verified_at',
        'consumed_at',
        'pending_secret',
        'code_hmac',
        'hmac_key_id',
        'recovery_code_hash',
    ];

    protected $hidden = [
        'pending_secret',
        'code_hmac',
        'recovery_code_hash',
        'credentials_fingerprint',
        'destination_hash',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'type' => AdminAuthChallengeType::class,
            'expires_at' => 'datetime',
            'last_sent_at' => 'datetime',
            'verified_at' => 'datetime',
            'consumed_at' => 'datetime',
            'pending_secret' => 'encrypted',
            'failed_attempts' => 'integer',
            'send_count' => 'integer',
            'admin_auth_version' => 'integer',
            'settings_version' => 'integer',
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
