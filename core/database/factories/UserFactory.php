<?php

declare(strict_types=1);

namespace Database\Factories;

use App\Enums\RoleSlug;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

/**
 * @extends Factory<User>
 */
class UserFactory extends Factory
{
    protected $model = User::class;

    /**
     * モデル生成用のデフォルト属性
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'name' => fake()->name(),
            'email' => fake()->unique()->safeEmail(),
            'email_verified_at' => now(),
            'password' => Hash::make('password'),
            'role' => RoleSlug::Customer->value,
            'login_disabled' => false,
            'is_superuser' => false,
            'remember_token' => Str::random(10),
        ];
    }

    /**
     * 管理者ユーザ状態
     */
    public function admin(): static
    {
        return $this->state(fn () => ['role' => RoleSlug::Admin->value]);
    }

    /**
     * 唯一スーパーユーザ（初期管理者相当）
     */
    public function superuser(): static
    {
        return $this->state(fn () => [
            'role' => RoleSlug::Admin->value,
            'is_superuser' => true,
        ]);
    }

    /**
     * 編集者ユーザ状態
     */
    public function editor(): static
    {
        return $this->state(fn () => ['role' => RoleSlug::Editor->value]);
    }

    /**
     * 表示名未設定の会員
     */
    public function unnamed(): static
    {
        return $this->state(fn () => ['name' => null]);
    }
}
