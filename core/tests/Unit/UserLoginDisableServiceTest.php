<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Domain\User\Services\UserLoginDisableService;
use App\Enums\RoleSlug;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Validation\ValidationException;
use Tests\TestCase;

/** ログイン不可フラグの付与・解除制約 */
class UserLoginDisableServiceTest extends TestCase
{
    use RefreshDatabase;

    private UserLoginDisableService $service;

    /** {@inheritDoc} */
    protected function setUp(): void
    {
        parent::setUp();
        $this->service = $this->app->make(UserLoginDisableService::class);
    }

    /** 管理者は編集者へログイン不可を付けられる */
    public function test_admin_actor_can_disable_editor_login(): void
    {
        $this->expectNotToPerformAssertions();

        $actor = User::factory()->admin()->create();
        $target = User::factory()->editor()->create(['login_disabled' => false]);

        $this->service->assertUpdateAllowed($target, true, $actor);
    }

    /** スーパーユーザは他の管理者へログイン不可を付けられる */
    public function test_superuser_actor_can_disable_admin_login(): void
    {
        $this->expectNotToPerformAssertions();

        $actor = User::factory()->superuser()->create();
        $target = User::factory()->admin()->create(['login_disabled' => false]);

        $this->service->assertUpdateAllowed($target, true, $actor);
    }

    /** 管理者は会員へログイン不可を付けられる */
    public function test_admin_actor_can_disable_customer_login(): void
    {
        $this->expectNotToPerformAssertions();

        $actor = User::factory()->admin()->create();
        $target = User::factory()->create([
            'role' => RoleSlug::Customer->value,
            'login_disabled' => false,
        ]);

        $this->service->assertUpdateAllowed($target, true, $actor);
    }

    /** スーパーユーザは会員のログイン不可を解除できる */
    public function test_superuser_actor_can_clear_customer_login_disable(): void
    {
        $this->expectNotToPerformAssertions();

        $actor = User::factory()->superuser()->create();
        $target = User::factory()->create([
            'role' => RoleSlug::Customer->value,
            'login_disabled' => true,
        ]);

        $this->service->assertUpdateAllowed($target, false, $actor);
    }

    /** 値が変わらなければ操作者を問わず許可する */
    public function test_allows_noop_when_value_unchanged(): void
    {
        $this->expectNotToPerformAssertions();

        $actor = User::factory()->editor()->create();
        $target = User::factory()->create(['login_disabled' => false]);

        $this->service->assertUpdateAllowed($target, false, $actor);
    }

    /** スーパーユーザでない管理者は他の管理者ロールのフラグを変更できない */
    public function test_rejects_non_superuser_admin_changing_admin_flag(): void
    {
        $actor = User::factory()->admin()->create();
        $target = User::factory()->admin()->create(['login_disabled' => false]);

        $this->expectException(ValidationException::class);

        $this->service->assertUpdateAllowed($target, true, $actor);
    }

    /** スーパーユーザ対象への付与は拒否する */
    public function test_rejects_disabling_superuser_target(): void
    {
        $actor = User::factory()->superuser()->create(['login_disabled' => false]);

        $this->expectException(ValidationException::class);

        $this->service->assertUpdateAllowed($actor, true, $actor);
    }
}
