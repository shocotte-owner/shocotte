<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Enums\RoleSlug;
use App\Models\Role;
use App\Models\User;
use Database\Seeders\DefaultRolesSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\Support\ResolvesRoleIds;
use Tests\Support\SetsEnabledModules;
use Tests\TestCase;

/**
 * 管理ユーザー API の roleId 入力（camel のみ・カスタムは rbac 有効時）
 */
final class UserRoleIdWireApiTest extends TestCase
{
    use RefreshDatabase;
    use ResolvesRoleIds;
    use SetsEnabledModules;

    /** {@inheritDoc} */
    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(DefaultRolesSeeder::class);
    }

    /** camel roleId で作成でき、互換 role 列も揃う */
    public function test_store_accepts_builtin_role_id(): void
    {
        Sanctum::actingAs(User::factory()->admin()->create());
        $editorId = $this->roleId(RoleSlug::Editor);

        $this->postJson('/api/admin/users', [
            'name' => 'By Role Id',
            'email' => 'by-role-id@example.com',
            'password' => 'password123',
            'roleId' => $editorId,
        ])
            ->assertCreated()
            ->assertJsonPath('roleId', $editorId)
            ->assertJsonPath('role', RoleSlug::Editor->value)
            ->assertJsonMissingPath('role_id');

        $this->assertDatabaseHas('users', [
            'email' => 'by-role-id@example.com',
            'role' => RoleSlug::Editor->value,
            'role_id' => $editorId,
        ]);
    }

    /** 文字列 role In は受けず roleId 必須 */
    public function test_store_rejects_string_role_without_role_id(): void
    {
        Sanctum::actingAs(User::factory()->admin()->create());

        $this->postJson('/api/admin/users', [
            'name' => 'No Role Id',
            'email' => 'no-role-id@example.com',
            'password' => 'password123',
            'role' => RoleSlug::Editor->value,
        ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['roleId']);

        $this->assertDatabaseMissing('users', ['email' => 'no-role-id@example.com']);
    }

    /** snake の role_id は受けない */
    public function test_store_rejects_snake_role_id(): void
    {
        Sanctum::actingAs(User::factory()->admin()->create());
        $editorId = $this->roleId(RoleSlug::Editor);

        $this->postJson('/api/admin/users', [
            'name' => 'Snake Role',
            'email' => 'snake-role@example.com',
            'password' => 'password123',
            'role_id' => $editorId,
        ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['roleId']);

        $this->assertDatabaseMissing('users', ['email' => 'snake-role@example.com']);
    }

    /** rbac OFF ではカスタム roleId を拒否する */
    public function test_store_rejects_custom_role_id_when_rbac_off(): void
    {
        $this->setEnabledModules([]);
        $custom = Role::query()->create([
            'slug' => 'custom-ops',
            'name' => '運用',
            'can_access_backend' => true,
            'is_builtin' => false,
        ]);
        Sanctum::actingAs(User::factory()->admin()->create());

        $this->postJson('/api/admin/users', [
            'name' => 'Custom Off',
            'email' => 'custom-off@example.com',
            'password' => 'password123',
            'roleId' => $custom->id,
        ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['roleId']);

        $this->assertDatabaseMissing('users', ['email' => 'custom-off@example.com']);
    }

    /** 候補一覧は OFF で builtin のみ（会員は includeCustomer 時） */
    public function test_assignable_roles_builtin_only_when_rbac_off(): void
    {
        $this->setEnabledModules([]);
        Role::query()->create([
            'slug' => 'custom-ops',
            'name' => '運用',
            'can_access_backend' => true,
            'is_builtin' => false,
        ]);
        Sanctum::actingAs(User::factory()->admin()->create());

        $withoutCustomer = $this->getJson('/api/admin/users/assignable-roles')
            ->assertOk()
            ->json();
        $slugs = array_column($withoutCustomer, 'slug');
        $this->assertSame([RoleSlug::Admin->value, RoleSlug::Editor->value], $slugs);

        $withCustomer = $this->getJson('/api/admin/users/assignable-roles?includeCustomer=1')
            ->assertOk()
            ->json();
        $this->assertSame(
            [RoleSlug::Admin->value, RoleSlug::Customer->value, RoleSlug::Editor->value],
            array_column($withCustomer, 'slug'),
        );
    }
}
