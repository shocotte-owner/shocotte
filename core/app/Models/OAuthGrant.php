<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

/**
 * MCP OAuth の認可 grant（access／refresh の一括失効単位）
 */
class OAuthGrant extends Model
{
    /** @var string */
    protected $table = 'oauth_grants';

    /** @var string */
    protected $keyType = 'string';

    /** @var bool */
    public $incrementing = false;

    /** @var list<string> */
    protected $guarded = [];

    /**
     * @var array<string, string>
     */
    protected $casts = [
        'scopes' => 'array',
        'revoked' => 'bool',
        'expires_at' => 'datetime',
        'last_used_at' => 'datetime',
    ];

    /**
     * Passport 用データベース接続名
     */
    public function getConnectionName(): ?string
    {
        return parent::getConnectionName() ?? config('passport.connection');
    }
}
