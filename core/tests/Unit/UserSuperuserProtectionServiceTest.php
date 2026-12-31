<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Domain\User\Services\UserSuperuserProtectionService;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Validation\ValidationException;
use Tests\TestCase;

/** スーパーユーザへの他者更新拒否 */
class UserSuperuserProtectionServiceTest extends TestCase
{
    use RefreshDatabase;

    private UserSuperuserProtectionService $service;

    /** {@inheritDoc} */
    protected function setUp(): void
    {
        parent::setUp();
        $this->service = $this->app->make(UserSuperuserProtectionService::class);
    }

    /** 本人はスーパーユーザを更新できる */
    public function test_allows_superuser_updating_self(): void
    {
        $this->expectNotToPerformAssertions();

        $user = User::factory()->superuser()->create();

        $this->service->assertActorMayUpdate($user, $user);
    }

    /** 他の管理者はスーパーユーザを更新できない */
    public function test_rejects_other_admin_updating_superuser(): void
    {
        $actor = User::factory()->admin()->create();
        $target = User::factory()->superuser()->create();

        $this->expectException(ValidationException::class);

        $this->service->assertActorMayUpdate($target, $actor);
    }

    /** スーパーユーザでない対象は他者更新をこのサービスでは拒否しない */
    public function test_allows_updating_non_superuser_target(): void
    {
        $this->expectNotToPerformAssertions();

        $actor = User::factory()->admin()->create();
        $target = User::factory()->editor()->create();

        $this->service->assertActorMayUpdate($target, $actor);
    }
}
