<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;

/**
 * 会員登録時規約・プライバシーの版スナップショット
 *
 * @property int                             $id
 * @property Carbon      $effective_at
 * @property string                          $privacy_html
 * @property string                          $terms_html
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
class MemberRegistrationLegalVersion extends Model
{
    /**
     * @var list<string>
     */
    protected $fillable = [
        'effective_at',
        'privacy_html',
        'terms_html',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'effective_at' => 'datetime',
        ];
    }

    /**
     * この版に同意した会員
     *
     * @return HasMany<User, $this>
     */
    public function users(): HasMany
    {
        return $this->hasMany(User::class, 'member_registration_legal_version_id');
    }
}
