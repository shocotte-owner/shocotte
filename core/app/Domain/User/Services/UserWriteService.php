<?php

declare(strict_types=1);

namespace App\Domain\User\Services;

use App\Domain\Authorization\Services\AdminAuthenticationInvalidator;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;

/**
 * ユーザーの永続化
 */
final class UserWriteService
{
    /**
     * @param AdminAuthenticationInvalidator $authentication 旧認証の失効
     */
    public function __construct(private readonly AdminAuthenticationInvalidator $authentication) {}

    /**
     * ユーザーを作成する（password は平文を受け取りハッシュ化する）
     *
     * @param  array<string, mixed> $attributes 検証済み属性
     */
    public function create(array $attributes): User
    {
        return User::query()->create($this->withHashedPassword($attributes));
    }

    /**
     * ユーザーを更新する（password がある場合のみハッシュ化）
     *
     * @param  User                 $user       対象ユーザ
     * @param  array<string, mixed> $attributes 検証済み属性
     */
    public function update(User $user, array $attributes): User
    {
        if (array_key_exists('password', $attributes)) {
            if ($attributes['password'] === null || $attributes['password'] === '') {
                unset($attributes['password']);
            } else {
                $attributes = $this->withHashedPassword($attributes);
            }
        }

        return DB::transaction(function () use ($user, $attributes): User {
            $locked = User::query()->whereKey($user->id)->lockForUpdate()->firstOrFail();
            $locked->fill($attributes);
            $changed = $locked->isDirty(['password', 'email', 'login_disabled']);
            $locked->save();

            return $changed ? $this->authentication->invalidate($locked) : $locked;
        });
    }

    /**
     * admin_locale を更新する
     *
     * @param  User        $user   対象ユーザ
     * @param  string|null $locale 正規化済み locale（null で未設定）
     */
    public function updateAdminLocale(User $user, ?string $locale): User
    {
        $user->update(['admin_locale' => $locale]);

        return $user->fresh() ?? $user;
    }

    /**
     * @param  array<string, mixed> $attributes 属性
     * @return array<string, mixed>
     */
    private function withHashedPassword(array $attributes): array
    {
        if (array_key_exists('password', $attributes) && is_string($attributes['password'])) {
            $attributes['password'] = Hash::make($attributes['password']);
        }

        return $attributes;
    }
}
