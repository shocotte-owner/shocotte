<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Enums\RoleSlug;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/** 会員 / 管理セッションの排他 */
class CrossSessionAuthTest extends TestCase
{
    use RefreshDatabase;

    /** 会員ログイン中は管理 login が 409 になり、セッションは会員のまま */
    public function test_member_session_blocks_admin_login_with_409(): void
    {
        $customer = User::factory()->create([
            'role' => RoleSlug::Customer->value,
            'password' => 'password123',
        ]);
        $admin = User::factory()->admin()->create(['password' => 'password123']);

        $this->postJson('/api/member/login', [
            'email' => $customer->email,
            'password' => 'password123',
        ])->assertOk();

        $this->postJson('/api/admin/login', [
            'email' => $admin->email,
            'password' => 'password123',
        ])->assertStatus(409);

        $this->getJson('/api/auth/me')
            ->assertOk()
            ->assertJsonPath('user.email', $customer->email)
            ->assertJsonPath('user.role', RoleSlug::Customer->value);
    }

    /** 管理ログイン中は会員 login が 403 になり、セッションは管理のまま */
    public function test_admin_session_blocks_member_login_with_403(): void
    {
        $admin = User::factory()->admin()->create(['password' => 'password123']);
        $customer = User::factory()->create([
            'role' => RoleSlug::Customer->value,
            'password' => 'password123',
        ]);

        $this->postJson('/api/admin/login', [
            'email' => $admin->email,
            'password' => 'password123',
        ])->assertOk();

        $this->postJson('/api/member/login', [
            'email' => $customer->email,
            'password' => 'password123',
        ])->assertForbidden();

        $this->getJson('/api/auth/me')
            ->assertOk()
            ->assertJsonPath('user.email', $admin->email)
            ->assertJsonPath('user.role', RoleSlug::Admin->value);
    }

    /** 管理ログイン中は会員 register が 403 になり、セッションは管理のまま */
    public function test_admin_session_blocks_member_register_with_403(): void
    {
        $admin = User::factory()->admin()->create(['password' => 'password123']);

        $this->postJson('/api/admin/login', [
            'email' => $admin->email,
            'password' => 'password123',
        ])->assertOk();

        $this->postJson('/api/member/register', [
            'email' => 'new@example.com',
            'password' => 'password123',
        ])->assertForbidden();

        $this->getJson('/api/auth/me')
            ->assertOk()
            ->assertJsonPath('user.email', $admin->email);
    }
}
