<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Domain\User\Services\UserRoleAssignmentService;
use App\Enums\RoleSlug;
use App\Models\Role;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Validation\ValidationException;
use Tests\Support\ResolvesRoleIds;
use Tests\Support\SetsEnabledModules;
use Tests\TestCase;

/** 会員・スーパーユーザのロール固定（role_id） */
class UserRoleAssignmentServiceTest extends TestCase
{
    use RefreshDatabase;
    use ResolvesRoleIds;
    use SetsEnabledModules;

    private UserRoleAssignmentService $service;

    /** {@inheritDoc} */
    protected function setUp(): void
    {
        parent::setUp();
        $this->service = $this->app->make(UserRoleAssignmentService::class);
    }

    /** 会員を編集者へ変えようとすると ValidationException */
    public function test_rejects_changing_customer_to_editor(): void
    {
        $user = User::factory()->create(['role' => RoleSlug::Customer->value]);

        $this->expectException(ValidationException::class);

        $this->service->assertUpdateAllowed($user, $this->roleId(RoleSlug::Editor));
    }

    /** 会員のままなら許可する */
    public function test_allows_keeping_customer_role(): void
    {
        $this->expectNotToPerformAssertions();

        $user = User::factory()->create(['role' => RoleSlug::Customer->value]);

        $this->service->assertUpdateAllowed($user, $this->roleId(RoleSlug::Customer));
    }

    /** スーパーユーザを編集者へ変えようとすると ValidationException */
    public function test_rejects_changing_superuser_to_editor(): void
    {
        $user = User::factory()->superuser()->create();

        $this->expectException(ValidationException::class);

        $this->service->assertUpdateAllowed($user, $this->roleId(RoleSlug::Editor));
    }

    /** スーパーユーザのままなら許可する */
    public function test_allows_keeping_superuser_admin_role(): void
    {
        $this->expectNotToPerformAssertions();

        $user = User::factory()->superuser()->create();

        $this->service->assertUpdateAllowed($user, $this->roleId(RoleSlug::Admin));
    }

    /** スーパーユーザでない管理者のロール変更はこのサービスでは拒否しない */
    public function test_allows_non_superuser_admin_role_change(): void
    {
        $this->expectNotToPerformAssertions();

        $user = User::factory()->admin()->create();

        $this->service->assertUpdateAllowed($user, $this->roleId(RoleSlug::Editor));
    }

    /** 管理ユーザーを会員へ変えようとすると ValidationException */
    public function test_rejects_changing_backend_user_to_customer(): void
    {
        $user = User::factory()->editor()->create();

        $this->expectException(ValidationException::class);

        $this->service->assertUpdateAllowed($user, $this->roleId(RoleSlug::Customer));
    }

    /** 編集者のロール変更はこのサービスでは拒否しない */
    public function test_allows_editor_role_change_here(): void
    {
        $this->expectNotToPerformAssertions();

        $user = User::factory()->editor()->create();

        $this->service->assertUpdateAllowed($user, $this->roleId(RoleSlug::Admin));
    }

    /** rbac OFF ではカスタム role_id を受理しない */
    public function test_rejects_custom_role_id_when_rbac_disabled(): void
    {
        $this->setEnabledModules([]);
        $custom = Role::query()->create([
            'slug' => 'custom-ops',
            'name' => '運用',
            'can_access_backend' => true,
            'is_builtin' => false,
        ]);
        $user = User::factory()->editor()->create();

        try {
            $this->service->assertUpdateAllowed($user, (int) $custom->id);
            $this->fail('Expected ValidationException');
        } catch (ValidationException $e) {
            $this->assertArrayHasKey('role_id', $e->errors());
        }
    }
}
