<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Domain\User\Services\SyncUserRoleIdsFromRoleSlugs;
use App\Domain\User\Services\UserWriteService;
use App\Enums\RoleSlug;
use App\Models\Role;
use App\Models\User;
use Database\Seeders\DefaultRolesSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

/**
 * users.role_id と Role・assignedRole
 */
final class UserRoleIdRelationTest extends TestCase
{
    use RefreshDatabase;

    /** Role が roles 表を読める */
    public function test_core_role_model_reads_roles_table(): void
    {
        $this->seed(DefaultRolesSeeder::class);

        $admin = Role::query()->where('slug', RoleSlug::Admin->value)->first();

        $this->assertNotNull($admin);
        $this->assertTrue($admin->is_builtin);
        $this->assertTrue($admin->can_access_backend);
    }

    /** role_id があれば assignedRole で Role に辿れる */
    public function test_user_assigned_role_belongs_to_core_role(): void
    {
        $this->seed(DefaultRolesSeeder::class);

        $role = Role::query()->where('slug', RoleSlug::Editor->value)->firstOrFail();
        $user = User::factory()->editor()->create([
            'role_id' => $role->id,
        ]);

        $user->load('assignedRole');

        $this->assertTrue($user->assignedRole?->is($role));
        $this->assertSame(RoleSlug::Editor, $user->role);
    }

    /** slug のみの既存行から role_id を埋められる */
    public function test_sync_fills_role_id_from_role_slug(): void
    {
        $this->seed(DefaultRolesSeeder::class);

        $userId = DB::table('users')->insertGetId([
            'name' => 'ロール同期テスト',
            'email' => 'migrate-role@example.com',
            'password' => Hash::make('password'),
            'role' => RoleSlug::Admin->value,
            'role_id' => null,
            'login_disabled' => false,
            'is_superuser' => false,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $updated = (new SyncUserRoleIdsFromRoleSlugs)->sync();

        $this->assertSame(1, $updated);

        $adminId = (int) Role::query()->where('slug', RoleSlug::Admin->value)->value('id');
        $this->assertSame(
            $adminId,
            (int) DB::table('users')->where('id', $userId)->value('role_id'),
        );
    }

    /** roles 行が無い slug は role_id を埋めない（否定） */
    public function test_sync_skips_unknown_role_slug(): void
    {
        $this->seed(DefaultRolesSeeder::class);

        DB::table('users')->insert([
            'name' => '不明ロール',
            'email' => 'unknown-role@example.com',
            'password' => Hash::make('password'),
            'role' => 'not-a-real-role',
            'role_id' => null,
            'login_disabled' => false,
            'is_superuser' => false,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $updated = (new SyncUserRoleIdsFromRoleSlugs)->sync();

        $this->assertSame(0, $updated);
        $this->assertNull(
            DB::table('users')->where('email', 'unknown-role@example.com')->value('role_id'),
        );
    }

    /** canAccessBackend は roles.can_access_backend（文字列 role だけでは不可） */
    public function test_can_access_backend_uses_roles_flag_not_string_role_alone(): void
    {
        $this->seed(DefaultRolesSeeder::class);

        $editor = Role::query()->where('slug', RoleSlug::Editor->value)->firstOrFail();
        $withRoleId = User::factory()->create([
            'role' => RoleSlug::Customer->value,
            'role_id' => $editor->id,
        ]);
        $withRoleId->unsetRelation('assignedRole');

        $this->assertTrue($withRoleId->canAccessBackend());

        $stringOnly = new User;
        $stringOnly->role = RoleSlug::Admin->value;

        $this->assertFalse($stringOnly->canAccessBackend());
    }

    /** isCustomer は roles.slug = customer（role_id） */
    public function test_is_customer_uses_assigned_role_slug(): void
    {
        $this->seed(DefaultRolesSeeder::class);

        $customer = User::factory()->create(['role' => RoleSlug::Customer->value]);
        $editor = User::factory()->editor()->create();

        $this->assertTrue($customer->isCustomer());
        $this->assertFalse($editor->isCustomer());

        $stringOnly = new User;
        $stringOnly->role = RoleSlug::Customer->value;

        $this->assertFalse($stringOnly->isCustomer());
    }

    /** backendUsers は会員以外。入場フラグは一覧に使わない */
    public function test_scopes_filter_by_assigned_role(): void
    {
        $this->seed(DefaultRolesSeeder::class);

        User::factory()->admin()->create();
        User::factory()->editor()->create();
        User::factory()->create(['role' => RoleSlug::Customer->value]);

        $noBackendCustom = Role::query()->create([
            'slug' => 'custom-ops',
            'name' => '運用カスタム',
            'can_access_backend' => false,
            'is_builtin' => false,
        ]);
        User::factory()->editor()->create(['role_id' => $noBackendCustom->id]);

        $this->assertSame(3, User::query()->backendUsers()->count());
        $this->assertSame(1, User::query()->customers()->count());
    }

    /** 更新で role slug を変えると role_id も追随する（以前は role_id が残る不整合） */
    public function test_updating_role_slug_syncs_role_id(): void
    {
        $this->seed(DefaultRolesSeeder::class);

        $adminId = (int) Role::query()->where('slug', RoleSlug::Admin->value)->value('id');
        $editorId = (int) Role::query()->where('slug', RoleSlug::Editor->value)->value('id');

        $user = User::factory()->admin()->create([
            'role_id' => $adminId,
        ]);
        $this->assertSame($adminId, (int) $user->role_id);

        $updated = $this->app->make(UserWriteService::class)->update($user, [
            'role' => RoleSlug::Editor->value,
        ]);

        $this->assertSame(RoleSlug::Editor, $updated->role);
        $this->assertSame($editorId, (int) $updated->role_id);
        $this->assertDatabaseHas('users', [
            'id' => $user->id,
            'role' => RoleSlug::Editor->value,
            'role_id' => $editorId,
        ]);
    }

    /** role を触らない更新では既存 role_id を維持する */
    public function test_update_without_role_keeps_role_id(): void
    {
        $this->seed(DefaultRolesSeeder::class);

        $editorId = (int) Role::query()->where('slug', RoleSlug::Editor->value)->value('id');
        $user = User::factory()->editor()->create(['role_id' => $editorId]);

        $updated = $this->app->make(UserWriteService::class)->update($user, [
            'name' => 'Renamed Only',
        ]);

        $this->assertSame('Renamed Only', $updated->name);
        $this->assertSame($editorId, (int) $updated->role_id);
    }

    /** role_id 更新で builtin なら互換 role 列も追随する */
    public function test_updating_role_id_syncs_role_slug_for_builtin(): void
    {
        $this->seed(DefaultRolesSeeder::class);

        $adminId = (int) Role::query()->where('slug', RoleSlug::Admin->value)->value('id');
        $editorId = (int) Role::query()->where('slug', RoleSlug::Editor->value)->value('id');
        $user = User::factory()->admin()->create([
            'role_id' => $adminId,
        ]);

        $updated = $this->app->make(UserWriteService::class)->update($user, [
            'role_id' => $editorId,
        ]);

        $this->assertSame(RoleSlug::Editor, $updated->role);
        $this->assertSame($editorId, (int) $updated->role_id);
    }

    /** カスタム role_id では互換 role 列（RoleSlug）を壊さない */
    public function test_custom_role_id_keeps_compat_role_slug(): void
    {
        $this->seed(DefaultRolesSeeder::class);

        $custom = Role::query()->create([
            'slug' => 'custom-ops',
            'name' => '運用',
            'can_access_backend' => true,
            'is_builtin' => false,
        ]);
        $user = User::factory()->editor()->create();
        $compat = $user->role;

        $updated = $this->app->make(UserWriteService::class)->update($user, [
            'role_id' => $custom->id,
        ]);

        $this->assertSame($compat, $updated->role);
        $this->assertSame((int) $custom->id, (int) $updated->role_id);
    }
}
