<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Domain\User\Actions\PaginateAdminUsersAction;
use App\Domain\User\Dto\AdminUserListCriteria;
use App\Domain\User\Services\UserDeletionService;
use App\Enums\RoleSlug;
use App\Models\Role;
use App\Models\User;
use Database\Seeders\DefaultRolesSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/**
 * 管理画面ユーザー一覧 Action の読み取り契約
 */
class PaginateAdminUsersActionTest extends TestCase
{
    use RefreshDatabase;

    private PaginateAdminUsersAction $action;

    /** {@inheritDoc} */
    protected function setUp(): void
    {
        parent::setUp();
        $this->action = $this->app->make(PaginateAdminUsersAction::class);
    }

    /** backendUsers は会員以外（admin / editor）、ID 昇順 */
    public function test_paginate_backend_returns_admin_and_editor_only(): void
    {
        $admin = User::factory()->admin()->create(['name' => 'Z Admin']);
        $editor = User::factory()->editor()->create(['name' => 'A Editor']);
        $customer = User::factory()->create([
            'role' => RoleSlug::Customer->value,
            'name' => 'Member One',
        ]);

        $paginator = $this->action->paginateBackend(AdminUserListCriteria::empty(), false);
        $backendIds = collect($paginator->items())->pluck('id')->all();

        $this->assertSame([$admin->id, $editor->id], $backendIds);
        $this->assertNotContains($customer->id, $backendIds);
    }

    /** 入場不可のカスタムロールでも管理ユーザー一覧に残る（否定） */
    public function test_paginate_backend_includes_custom_role_without_backend_access(): void
    {
        $this->seed(DefaultRolesSeeder::class);

        $custom = Role::query()->create([
            'slug' => 'custom-ops',
            'name' => '運用カスタム',
            'can_access_backend' => false,
            'is_builtin' => false,
        ]);
        $assigned = User::factory()->editor()->create([
            'name' => 'Custom Assigned',
            'role_id' => $custom->id,
        ]);
        $customer = User::factory()->create([
            'role' => RoleSlug::Customer->value,
            'name' => 'Member Only',
        ]);

        $ids = collect(
            $this->action->paginateBackend(AdminUserListCriteria::empty(), false)->items(),
        )->pluck('id')->all();

        $this->assertContains($assigned->id, $ids);
        $this->assertNotContains($customer->id, $ids);
        $this->assertFalse($assigned->canAccessBackend());
    }

    /** customers は customer のみ、新規登録順 */
    public function test_paginate_customers_returns_customers_only(): void
    {
        User::factory()->admin()->create();
        $customer = User::factory()->create(['role' => RoleSlug::Customer->value]);

        $paginator = $this->action->paginateCustomers(AdminUserListCriteria::empty(), false);
        $customerIds = collect($paginator->items())->pluck('id')->all();

        $this->assertSame([$customer->id], $customerIds);
    }

    /** includeDeleted=false では soft delete 済みを除外 */
    public function test_paginate_customers_excludes_deleted_by_default(): void
    {
        $active = User::factory()->create(['role' => RoleSlug::Customer->value]);
        $deleted = User::factory()->create(['role' => RoleSlug::Customer->value]);
        app(UserDeletionService::class)->deactivate($deleted);

        $ids = collect(
            $this->action->paginateCustomers(AdminUserListCriteria::empty(), false)->items(),
        )->pluck('id')->all();

        $this->assertContains($active->id, $ids);
        $this->assertNotContains($deleted->id, $ids);
    }

    /** includeDeleted=true では soft delete 済みを含む */
    public function test_paginate_customers_includes_deleted_when_requested(): void
    {
        $deleted = User::factory()->create(['role' => RoleSlug::Customer->value]);
        app(UserDeletionService::class)->deactivate($deleted);

        $ids = collect(
            $this->action->paginateCustomers(AdminUserListCriteria::empty(), true)->items(),
        )->pluck('id')->all();

        $this->assertContains($deleted->id, $ids);
    }

    /** q で name / email を部分一致検索する */
    public function test_paginate_customers_filters_by_q(): void
    {
        $match = User::factory()->create([
            'role' => RoleSlug::Customer->value,
            'name' => 'Target Member',
            'email' => 'other@example.com',
        ]);
        User::factory()->create([
            'role' => RoleSlug::Customer->value,
            'name' => 'Other',
            'email' => 'x@example.com',
        ]);

        $query = new AdminUserListCriteria(q: 'target', sort: null, dir: null);
        $ids = collect(
            $this->action->paginateCustomers($query, false)->items(),
        )->pluck('id')->all();

        $this->assertSame([$match->id], $ids);
    }

    /** sort / dir 指定時は並びを適用する */
    public function test_paginate_backend_sorts_by_email_asc(): void
    {
        $first = User::factory()->editor()->create(['email' => 'a@example.com']);
        $second = User::factory()->admin()->create(['email' => 'z@example.com']);

        $query = new AdminUserListCriteria(q: null, sort: 'email', dir: 'asc');
        $ids = collect(
            $this->action->paginateBackend($query, false)->items(),
        )->pluck('id')->all();

        $this->assertSame([$first->id, $second->id], $ids);
    }

    /** 会員一覧の既定順は ID 昇順 */
    public function test_paginate_customers_uses_id_asc_by_default(): void
    {
        $olderCustomer = User::factory()->create([
            'role' => RoleSlug::Customer->value,
            'created_at' => now()->subDay(),
        ]);
        $newerCustomer = User::factory()->create([
            'role' => RoleSlug::Customer->value,
            'created_at' => now(),
        ]);

        $customerIds = collect(
            $this->action->paginateCustomers(AdminUserListCriteria::empty(), false)->items(),
        )->pluck('id')->all();

        $this->assertSame([$olderCustomer->id, $newerCustomer->id], $customerIds);
    }

    /** backend / customers で perPage を独立に適用する */
    public function test_paginate_segments_use_independent_per_page(): void
    {
        config(['shocotte.admin_list_per_page.allowed' => [2, 3, 10, 20],
            'shocotte.admin_list_per_page.default' => 20,
        ]);

        User::factory()->count(3)->editor()->create();
        User::factory()->count(5)->create(['role' => RoleSlug::Customer->value]);

        $backend = $this->action->paginateBackend(AdminUserListCriteria::empty(), false, 2);
        $customers = $this->action->paginateCustomers(AdminUserListCriteria::empty(), false, 3);

        $this->assertSame(2, $backend->perPage());
        $this->assertSame(3, $customers->perPage());
    }
}
