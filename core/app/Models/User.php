<?php

declare(strict_types=1);

namespace App\Models;

use App\Enums\RoleSlug;
use App\Models\Concerns\InteractsWithApiWireInput;
use App\Models\Concerns\MapsApiWireInput;
use Database\Factories\UserFactory;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Illuminate\Support\Carbon;
use Laravel\Sanctum\HasApiTokens;

/**
 * 利用者（管理者・編集者・カスタマー）
 *
 * 認可・会員判定の参照は `role_id`（`roles`）。属性 `role`（RoleSlug）は互換用。
 * ability の解決は AuthorizationGate に委ねる（このモデルは権限ロジックを持たない）
 *
 * @property int $id
 * @property string|null $name
 * @property string $email
 * @property RoleSlug|null $role
 * @property int|null $role_id
 * @property bool $login_disabled
 * @property bool $is_superuser
 * @property string|null $admin_locale
 * @property string|null $admin_session_key
 * @property int $admin_auth_version
 * @property string|null $admin_session_auth_context
 * @property Carbon|null $admin_session_seen_at
 * @property int|null $member_registration_legal_version_id
 * @property Carbon|null $member_registration_legal_consented_at
 * @property Carbon|null $deleted_at
 *
 * @method static Builder<static> backendUsers()
 * @method static Builder<static> customers()
 */
class User extends Authenticatable implements MapsApiWireInput
{
    /** @use HasFactory<UserFactory> */
    use HasApiTokens, HasFactory, Notifiable, SoftDeletes;

    use InteractsWithApiWireInput;

    protected $fillable = [
        'name',
        'email',
        'password',
        'role',
        'role_id',
        'login_disabled',
        'is_superuser',
        'admin_locale',
        'email_verified_at',
        'member_registration_legal_version_id',
        'member_registration_legal_consented_at',
    ];

    protected $hidden = [
        'password',
        'remember_token',
        'admin_session_key',
        'admin_session_seen_at',
        'admin_auth_version',
        'admin_session_auth_context',
    ];

    /**
     * role_id が変わったとき互換列 role（RoleSlug）を追随する。
     * role（RoleSlug）だけが変わったときは roles.id を埋める。
     * カスタム roles 行は RoleSlug に載らないため、互換列は既存値または editor を残す
     */
    protected static function booted(): void
    {
        static::saving(function (User $user): void {
            if ($user->isDirty('role_id') && $user->role_id !== null) {
                self::syncCompatRoleFromRoleId($user);

                return;
            }

            if ($user->role_id !== null && ! $user->isDirty('role')) {
                return;
            }

            self::syncRoleIdFromRoleAttribute($user);
        });
    }

    /**
     * role_id から互換列 role を揃える
     *
     * @param  User $user 保存中のユーザ
     */
    private static function syncCompatRoleFromRoleId(User $user): void
    {
        $assigned = Role::query()->whereKey($user->role_id)->first();
        if ($assigned === null) {
            return;
        }

        $enum = RoleSlug::tryFrom($assigned->slug);
        if ($enum !== null) {
            $user->role = $enum;

            return;
        }

        if ($user->role === null) {
            $user->role = RoleSlug::Editor;
        }
    }

    /**
     * 互換列 role から role_id を埋める
     *
     * @param  User $user 保存中のユーザ
     */
    private static function syncRoleIdFromRoleAttribute(User $user): void
    {
        $slug = match (true) {
            $user->role instanceof RoleSlug => $user->role->value,
            is_string($user->getAttributes()['role'] ?? null) => (string) $user->getAttributes()['role'],
            default => null,
        };

        if ($slug === null || $slug === '') {
            return;
        }

        $roleSlug = RoleSlug::tryFrom($slug);
        if ($roleSlug !== null) {
            $role = Role::query()->firstOrCreate(
                ['slug' => $roleSlug->value],
                [
                    'name' => $roleSlug->label(),
                    'can_access_backend' => $roleSlug->canAccessBackend(),
                    'is_builtin' => true,
                ],
            );
            $user->role_id = (int) $role->id;

            return;
        }

        $roleId = Role::query()->where('slug', $slug)->value('id');
        if ($roleId === null) {
            return;
        }

        $user->role_id = (int) $roleId;
    }

    /**
     * 属性のキャスト定義
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
            'role' => RoleSlug::class,
            'login_disabled' => 'boolean',
            'is_superuser' => 'boolean',
            'member_registration_legal_consented_at' => 'datetime',
            'admin_session_seen_at' => 'datetime',
            'admin_auth_version' => 'integer',
        ];
    }

    /**
     * 紐づく roles の slug（role_id 経由）。未設定時は null
     */
    public function assignedRoleSlug(): ?string
    {
        if ($this->relationLoaded('assignedRole')) {
            $slug = $this->assignedRole?->slug;

            return is_string($slug) && $slug !== '' ? $slug : null;
        }

        if ($this->role_id === null) {
            return null;
        }

        $slug = $this->assignedRole()->value('slug');

        return is_string($slug) && $slug !== '' ? $slug : null;
    }

    /**
     * 管理画面（バックエンド）に入れるか（roles.can_access_backend）
     */
    public function canAccessBackend(): bool
    {
        if ($this->relationLoaded('assignedRole')) {
            return (bool) ($this->assignedRole?->can_access_backend);
        }

        if ($this->role_id === null) {
            return false;
        }

        return (bool) Role::query()->whereKey($this->role_id)->value('can_access_backend');
    }

    /**
     * 会員（roles.slug = customer）か
     */
    public function isCustomer(): bool
    {
        return $this->assignedRoleSlug() === RoleSlug::Customer->value;
    }

    /**
     * 管理者ロール（roles.slug = admin）か
     */
    public function isAdminRole(): bool
    {
        return $this->assignedRoleSlug() === RoleSlug::Admin->value;
    }

    /** ログイン不可フラグが付いているか */
    public function isLoginDisabled(): bool
    {
        return (bool) $this->login_disabled;
    }

    /** 唯一スーパーユーザか */
    public function isSuperuser(): bool
    {
        return (bool) $this->is_superuser;
    }

    /**
     * ユーザー管理の「管理ユーザー」一覧用（会員以外）
     *
     * 入場フラグ `can_access_backend` は使わない。管理画面に入れるかは canAccessBackend()
     *
     * @param  Builder<User> $query
     */
    public function scopeBackendUsers(Builder $query): void
    {
        $query->whereHas('assignedRole', static function (Builder $roleQuery): void {
            $roleQuery->where('slug', '!=', RoleSlug::Customer->value);
        });
    }

    /**
     * 会員ロールに絞る
     *
     * @param  Builder<User> $query
     */
    public function scopeCustomers(Builder $query): void
    {
        $query->whereHas('assignedRole', static function (Builder $roleQuery): void {
            $roleQuery->where('slug', RoleSlug::Customer->value);
        });
    }

    /**
     * 会員登録時に同意した規約版
     *
     * @return BelongsTo<MemberRegistrationLegalVersion, $this>
     */
    public function memberRegistrationLegalVersion(): BelongsTo
    {
        return $this->belongsTo(
            MemberRegistrationLegalVersion::class,
            'member_registration_legal_version_id',
        );
    }

    /**
     * roles 行（role_id）。属性 `role` とメソッド名が重なるため assignedRole とする
     *
     * @return BelongsTo<Role, $this>
     */
    public function assignedRole(): BelongsTo
    {
        return $this->belongsTo(Role::class, 'role_id');
    }

    /**
     * TOTP 資格情報。未登録なら null
     *
     * @return HasOne<AdminTwoFactorCredential, $this>
     */
    public function adminTwoFactorCredential(): HasOne
    {
        return $this->hasOne(AdminTwoFactorCredential::class);
    }

    /**
     * 本人用リカバリーコード
     *
     * @return HasMany<AdminTwoFactorRecoveryCode, $this>
     */
    public function adminTwoFactorRecoveryCodes(): HasMany
    {
        return $this->hasMany(AdminTwoFactorRecoveryCode::class);
    }

    /**
     * 未完了の認証要求と復旧要求
     *
     * @return HasMany<AdminAuthChallenge, $this>
     */
    public function adminAuthChallenges(): HasMany
    {
        return $this->hasMany(AdminAuthChallenge::class);
    }

    /** メール確認済みか */
    public function hasVerifiedEmail(): bool
    {
        return $this->email_verified_at !== null;
    }

    /** メール確認済みとして記録する */
    public function markEmailAsVerified(): bool
    {
        return $this->forceFill([
            'email_verified_at' => $this->freshTimestamp(),
        ])->save();
    }

    /** 確認用メールアドレス */
    public function getEmailForVerification(): string
    {
        return (string) $this->email;
    }
}
