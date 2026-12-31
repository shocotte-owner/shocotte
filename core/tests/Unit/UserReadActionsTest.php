<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Domain\User\Services\UserDeletionService;
use App\Domain\User\Services\UserReadService;
use App\Enums\RoleSlug;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/** ユーザー読み取り Service */
class UserReadActionsTest extends TestCase
{
    use RefreshDatabase;

    /** メールアドレスで 1 件取得 */
    public function test_find_by_email_returns_user(): void
    {
        $user = User::factory()->create(['email' => 'find-me@example.com']);

        $found = app(UserReadService::class)->findByEmail('find-me@example.com');

        $this->assertSame($user->id, $found?->id);
    }

    /** 存在しないメールは null */
    public function test_find_by_email_returns_null_when_missing(): void
    {
        $this->assertNull(app(UserReadService::class)->findByEmail('missing@example.com'));
    }

    /** 有効な会員のみカウント（soft delete 除外） */
    public function test_count_active_customers_excludes_deleted(): void
    {
        User::factory()->create(['role' => RoleSlug::Customer->value]);
        User::factory()->admin()->create();
        $deleted = User::factory()->create(['role' => RoleSlug::Customer->value]);
        app(UserDeletionService::class)->deactivate($deleted);

        $this->assertSame(1, app(UserReadService::class)->countActiveCustomers());
    }
}
