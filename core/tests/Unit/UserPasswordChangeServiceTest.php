<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Domain\User\Services\UserPasswordChangeService;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Validation\ValidationException;
use Tests\TestCase;

/** スーパーユーザのパスワード変更制約 */
class UserPasswordChangeServiceTest extends TestCase
{
    use RefreshDatabase;

    private UserPasswordChangeService $service;

    /** {@inheritDoc} */
    protected function setUp(): void
    {
        parent::setUp();
        $this->service = $this->app->make(UserPasswordChangeService::class);
    }

    /** 空のパスワードは検査しない */
    public function test_allows_empty_password(): void
    {
        $this->expectNotToPerformAssertions();

        $actor = User::factory()->admin()->create();
        $target = User::factory()->superuser()->create();

        $this->service->assertUpdateAllowed($target, '', $actor);
        $this->service->assertUpdateAllowed($target, null, $actor);
    }

    /** スーパーユーザ本人は自分のパスワードを変更できる */
    public function test_allows_superuser_changing_own_password(): void
    {
        $this->expectNotToPerformAssertions();

        $user = User::factory()->superuser()->create();

        $this->service->assertUpdateAllowed($user, 'new-password123', $user);
    }

    /** 他の管理者はスーパーユーザのパスワードを変更できない */
    public function test_rejects_other_admin_changing_superuser_password(): void
    {
        $actor = User::factory()->admin()->create();
        $target = User::factory()->superuser()->create();

        $this->expectException(ValidationException::class);

        $this->service->assertUpdateAllowed($target, 'new-password123', $actor);
    }

    /** 管理者同士のパスワード変更はこのサービスでは拒否しない */
    public function test_allows_admin_changing_other_admin_password(): void
    {
        $this->expectNotToPerformAssertions();

        $actor = User::factory()->admin()->create();
        $target = User::factory()->admin()->create();

        $this->service->assertUpdateAllowed($target, 'new-password123', $actor);
    }
}
