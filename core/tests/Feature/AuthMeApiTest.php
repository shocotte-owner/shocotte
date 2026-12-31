<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Enums\RoleSlug;
use App\Models\Role;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

/**
 * GET /api/auth/me の契約（UserResource 形状と ability）を固定する
 */
class AuthMeApiTest extends TestCase
{
    use RefreshDatabase;

    /** 未ログインは user=null / abilities=[] を返す */
    public function test_me_returns_null_for_guest(): void
    {
        $this->getJson('/api/auth/me')
            ->assertOk()
            ->assertExactJson(['user' => null, 'abilities' => []]);
    }

    /** ログイン済みは UserResource の形状と ability を返す */
    public function test_me_returns_user_resource_shape(): void
    {
        $admin = User::factory()->admin()->create();

        Sanctum::actingAs($admin);

        $response = $this->getJson('/api/auth/me')->assertOk();

        $response->assertJsonPath('user.id', $admin->id)
            ->assertJsonPath('user.email', $admin->email)
            ->assertJsonPath('user.role', 'admin')
            ->assertJsonPath('user.isAdminRole', true)
            ->assertJsonPath('user.isSuperuser', false)
            ->assertJsonPath('user.canAccessBackend', true);

        // UserResource が返すキーは固定（漏えい防止）
        $this->assertSame(
            ['id', 'name', 'email', 'role', 'isSuperuser', 'isAdminRole', 'canAccessBackend', 'adminLocale', 'resolvedAdminLocale'],
            array_keys($response->json('user')),
        );

        $this->assertNotEmpty($response->json('abilities'));
    }

    /** 互換 role が admin でも、割当がカスタムなら isAdminRole は false */
    public function test_me_is_admin_role_follows_assigned_role_not_compat_column(): void
    {
        $custom = Role::query()->create([
            'slug' => 'custom-ops',
            'name' => '運用',
            'can_access_backend' => true,
            'is_builtin' => false,
        ]);
        $user = User::factory()->admin()->create();
        $user->role_id = $custom->id;
        $user->save();

        Sanctum::actingAs($user->fresh());

        $this->getJson('/api/auth/me')
            ->assertOk()
            ->assertJsonPath('user.role', RoleSlug::Admin->value)
            ->assertJsonPath('user.isAdminRole', false);
    }
}
