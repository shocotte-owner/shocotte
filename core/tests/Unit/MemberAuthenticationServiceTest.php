<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Domain\Authorization\Services\AdminLoginChallengeService;
use App\Domain\Member\Actions\AuthenticateMemberAction;
use App\Domain\Member\Dto\MemberLoginContext;
use App\Domain\Member\Exceptions\BackendAccountMemberLoginUnavailable;
use App\Domain\Member\Exceptions\InvalidMemberCredentials;
use App\Domain\Member\Exceptions\MemberEmailVerificationRequired;
use App\Domain\Member\Services\MemberAuthenticationService;
use App\Domain\Member\Services\MemberLoginHistoryRecorder;
use App\Domain\Member\Services\MemberLoginRateLimiter;
use App\Domain\Member\Services\MemberProfileService;
use App\Domain\Setting\Services\SettingWriteService;
use App\Enums\RoleSlug;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/**
 * 会員ログインのActionとService境界
 */
final class MemberAuthenticationServiceTest extends TestCase
{
    use RefreshDatabase;

    private MemberAuthenticationService $authentication;

    /** {@inheritDoc} */
    protected function setUp(): void
    {
        parent::setUp();
        (new SettingWriteService)->ensureRegisteredKeysExist();
        $this->authentication = $this->app->make(MemberAuthenticationService::class);
    }

    /** Actionは認証後に履歴を記録してプロフィールDTOを返す */
    public function test_action_authenticates_and_returns_profile(): void
    {
        $user = User::factory()->create([
            'role' => RoleSlug::Customer->value,
            'email' => 'member@example.com',
            'password' => 'password123',
            'email_verified_at' => now(),
        ]);
        $action = new AuthenticateMemberAction(
            $this->authentication,
            $this->app->make(MemberLoginHistoryRecorder::class),
            $this->app->make(MemberProfileService::class),
            $this->app->make(AdminLoginChallengeService::class),
            $this->app->make(MemberLoginRateLimiter::class),
        );

        $result = $action->execute(
            ['email' => $user->email, 'password' => 'password123'],
            false,
            new MemberLoginContext('Test Browser', '203.0.113.10'),
        );

        self::assertSame($user->id, $result->user->id);
        self::assertFalse($result->canAccessBackend);
        $this->assertDatabaseHas('member_login_histories', [
            'user_id' => $user->id,
            'connection_summary' => '203.0.113.10',
        ]);
    }

    /** 資格情報が一致しない場合は専用Domain例外を投げる */
    public function test_service_rejects_invalid_credentials(): void
    {
        $this->expectException(InvalidMemberCredentials::class);

        $this->authentication->authenticate([
            'email' => 'missing@example.com',
            'password' => 'wrong-password',
        ], false);
    }

    /** バックエンドアカウントは会員ログインを拒否する */
    public function test_service_rejects_backend_account(): void
    {
        $user = User::factory()->admin()->create(['password' => 'password123']);

        $this->expectException(BackendAccountMemberLoginUnavailable::class);

        $this->authentication->authenticate([
            'email' => $user->email,
            'password' => 'password123',
        ], false);
    }

    /** 未確認会員はメール確認必須の専用Domain例外を投げる */
    public function test_service_rejects_unverified_member(): void
    {
        $user = User::factory()->create([
            'role' => RoleSlug::Customer->value,
            'password' => 'password123',
            'email_verified_at' => null,
        ]);

        $this->expectException(MemberEmailVerificationRequired::class);

        $this->authentication->authenticate([
            'email' => $user->email,
            'password' => 'password123',
        ], false);
    }
}
