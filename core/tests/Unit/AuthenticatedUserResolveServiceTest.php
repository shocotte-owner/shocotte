<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Domain\Authorization\Services\AuthenticatedUserResolveService;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/** 認証ユーザー出力状態の解決 */
final class AuthenticatedUserResolveServiceTest extends TestCase
{
    use RefreshDatabase;

    /** abilities と user 状態をまとめて返す */
    public function test_resolve_returns_user_resource_and_abilities(): void
    {
        $user = User::factory()->admin()->create();
        $result = app(AuthenticatedUserResolveService::class)->resolve($user);

        self::assertSame($user->id, $result->user->user->id);
        self::assertNotEmpty($result->abilities);
        self::assertContains('settings.manage', $result->abilities);
    }

    /** 権限のないユーザーは abilities が空 */
    public function test_resolve_user_without_role_has_empty_abilities(): void
    {
        $user = User::factory()->create(['role_id' => null]);
        $result = app(AuthenticatedUserResolveService::class)->resolve($user);

        self::assertSame($user->id, $result->user->user->id);
        self::assertSame([], $result->abilities);
    }
}
