<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Domain\Authorization\Enums\AdminTwoFactorSettingKey;
use App\Enums\RoleSlug;
use App\Models\ActivityLog;
use App\Models\AdminAuthChallenge;
use App\Models\AdminTwoFactorCredential;
use App\Models\Setting;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/**
 * 管理ログインの第一段階。追加認証が必要なときは guard を開始しない
 */
final class AdminLoginChallengeTest extends TestCase
{
    use RefreshDatabase;

    /** OFF のときは従来どおり完了し、省略の履歴は残さない */
    public function test_disabled_two_factor_completes_login_without_a_challenge(): void
    {
        config(['shocotte.admin_two_factor.superuser_disabled' => true]);
        $admin = User::factory()->admin()->create(['password' => 'password123']);

        $this->postJson('/api/admin/login', [
            'email' => $admin->email,
            'password' => 'password123',
        ])->assertOk()
            ->assertJsonPath('status', 'authenticated')
            ->assertJsonPath('user.email', $admin->email);

        $this->getJson('/api/auth/me')
            ->assertOk()
            ->assertJsonPath('user.email', $admin->email);
        $this->assertSame(0, AdminAuthChallenge::query()->count());
        $this->assertSame(0, ActivityLog::query()->where('action', 'admin.two_factor.environment_bypass')->count());
    }

    /** ON では未登録 TOTP を未認証の登録要求にし、管理 API へ入れない */
    public function test_enabled_two_factor_returns_a_challenge_without_logging_in(): void
    {
        $this->enableTwoFactor();
        $admin = User::factory()->admin()->create([
            'password' => 'password123',
            'remember_token' => null,
        ]);

        $response = $this->postJson('/api/admin/login', [
            'email' => $admin->email,
            'password' => 'password123',
            'remember' => true,
        ])->assertOk()
            ->assertJsonPath('status', 'enrollmentRequired')
            ->assertJsonPath('user', null)
            ->assertJsonPath('abilities', [])
            ->assertJsonPath('method', 'totp')
            ->assertJsonPath('next', 'verifyEmail');
        $this->assertIsString($response->json('resendAvailableAt'));

        $masked = $response->json('maskedDestination');
        $this->assertIsString($masked);
        $this->assertStringContainsString('no-store', (string) $response->headers->get('Cache-Control'));
        $sessionName = session()->getName();
        $sessionId = session()->getId();
        $this->assertStringNotContainsString($admin->email, (string) $response->getContent());
        $this->assertNull($admin->fresh()->remember_token);
        $this->assertSame(0, ActivityLog::query()->where('action', 'admin.login')->count());

        $this->getJson('/api/auth/me')->assertOk()->assertJsonPath('user', null);
        $this->getJson('/api/admin/dashboard')->assertUnauthorized();
        $this->getJson('/api/oauth/authorization')->assertUnauthorized();
        $this->withCredentials()->withCookie($sessionName, $sessionId);
        $this->getJson('/api/admin/login/challenge')
            ->assertOk()
            ->assertJsonPath('status', 'enrollmentRequired');
    }

    /** 登録済み TOTP はコード確認待ち、メール方式は送信先だけをマスクして返す */
    public function test_enrolled_totp_and_email_method_choose_challenge_required(): void
    {
        $this->enableTwoFactor();
        $admin = User::factory()->admin()->create(['password' => 'password123']);
        AdminTwoFactorCredential::query()->create([
            'user_id' => $admin->id,
            'secret' => 'JBSWY3DPEHPK3PXP',
            'confirmed_at' => now(),
        ]);

        $this->postJson('/api/admin/login', [
            'email' => $admin->email,
            'password' => 'password123',
        ])->assertOk()
            ->assertJsonPath('status', 'challengeRequired')
            ->assertJsonPath('method', 'totp')
            ->assertJsonPath('maskedDestination', null);

        $this->enableTwoFactor('email');
        $mailUser = User::factory()->admin()->create(['password' => 'password123']);
        $this->postJson('/api/admin/login', [
            'email' => $mailUser->email,
            'password' => 'password123',
        ])->assertOk()
            ->assertJsonPath('status', 'challengeRequired')
            ->assertJsonPath('method', 'email')
            ->assertJsonPath('next', 'verifyCode');
        $this->assertSame(1, AdminAuthChallenge::query()->whereNotNull('code_hmac')->count());
    }

    /** 要求の取得と破棄は同じブラウザーだけ。無いときは 401 */
    public function test_challenge_can_be_read_and_cancelled_only_for_the_same_browser(): void
    {
        $this->enableTwoFactor();
        $admin = User::factory()->admin()->create(['password' => 'password123']);
        $login = $this->postJson('/api/admin/login', [
            'email' => $admin->email,
            'password' => 'password123',
        ])->assertOk();
        $sessionName = session()->getName();
        $sessionId = session()->getId();

        $this->flushSession();
        $this->getJson('/api/admin/login/challenge')
            ->assertUnauthorized()
            ->assertJsonPath('errorCode', 'challengeNotFound');

        $this->withCredentials()->withCookie($sessionName, $sessionId);
        $this->getJson('/api/admin/login/challenge')
            ->assertOk()
            ->assertJsonPath('status', 'enrollmentRequired');
        $this->postJson('/api/admin/login/challenge/cancel')->assertNoContent();
        $this->getJson('/api/admin/login/challenge')->assertUnauthorized();
        $this->postJson('/api/admin/login/challenge/cancel')->assertUnauthorized();
        $this->assertSame(0, AdminAuthChallenge::query()->count());
    }

    /** 会員ログインが成立すると、残っていた管理ログイン要求は使えない */
    public function test_member_login_discards_the_pending_admin_challenge(): void
    {
        $this->enableTwoFactor();
        $admin = User::factory()->admin()->create(['password' => 'password123']);
        $customer = User::factory()->create([
            'role' => RoleSlug::Customer->value,
            'password' => 'password123',
        ]);
        $this->postJson('/api/admin/login', [
            'email' => $admin->email,
            'password' => 'password123',
        ])->assertOk();
        $bound = session()->getId();
        $this->keepBrowser();

        $this->postJson('/api/member/login', [
            'email' => $customer->email,
            'password' => 'password123',
        ])->assertOk();

        $this->assertSame(0, AdminAuthChallenge::query()->count());
        $this->getJson('/api/admin/login/challenge')->assertUnauthorized();
        $this->getJson('/api/auth/me')->assertJsonPath('user.email', $customer->email);
    }

    /** 環境変数の省略はスーパーユーザ本人だけログインを完了し、その事実を記録する */
    public function test_environment_bypass_logs_in_only_the_superuser(): void
    {
        $this->enableTwoFactor();
        config(['shocotte.admin_two_factor.superuser_disabled' => true]);
        $admin = User::factory()->admin()->create(['password' => 'password123']);

        $this->postJson('/api/admin/login', [
            'email' => $admin->email,
            'password' => 'password123',
        ])->assertOk()->assertJsonPath('status', 'enrollmentRequired');
        $this->assertSame(0, ActivityLog::query()->where('action', 'admin.two_factor.environment_bypass')->count());

        $superuser = User::factory()->superuser()->create(['password' => 'password123']);
        $this->postJson('/api/admin/login', [
            'email' => $superuser->email,
            'password' => 'password123',
        ])->assertOk()
            ->assertJsonPath('status', 'authenticated')
            ->assertJsonPath('user.email', $superuser->email);

        $this->getJson('/api/auth/me')->assertJsonPath('user.email', $superuser->email);
        $this->assertSame(
            'superuser_env',
            $superuser->fresh()->admin_session_auth_context,
        );
        $this->assertSame(1, ActivityLog::query()->where('action', 'admin.login')->count());
        $this->assertSame(1, ActivityLog::query()->where('action', 'admin.two_factor.environment_bypass')->count());
    }

    /** 資格情報不正は要求を作らず、回数を超えると 429 になる */
    public function test_invalid_credentials_and_password_attempt_limits(): void
    {
        $admin = User::factory()->admin()->create(['password' => 'password123']);

        $this->postJson('/api/admin/login', [
            'email' => $admin->email,
            'password' => 'wrong-password',
        ])->assertUnprocessable()
            ->assertJsonPath('errorCode', 'invalidCredentials');
        $this->assertSame(0, AdminAuthChallenge::query()->count());

        config([
            'shocotte.admin_two_factor.password_attempts_per_identifier' => 2,
            'shocotte.admin_two_factor.password_attempts_per_ip' => 30,
        ]);
        $this->postJson('/api/admin/login', [
            'email' => $admin->email,
            'password' => 'wrong-password',
        ])->assertUnprocessable();
        $this->postJson('/api/admin/login', [
            'email' => $admin->email,
            'password' => 'password123',
        ])->assertStatus(429)
            ->assertJsonPath('errorCode', 'tooManyAttempts');

        config([
            'shocotte.admin_two_factor.password_attempts_per_identifier' => 30,
            'shocotte.admin_two_factor.password_attempts_per_ip' => 1,
        ]);
        $other = User::factory()->admin()->create(['password' => 'password123']);
        $this->postJson('/api/admin/login', [
            'email' => $other->email,
            'password' => 'password123',
        ])->assertStatus(429);
    }

    /**
     * JSON リクエストはセッション Cookie を自分では返さないので、同じブラウザーとして付け直す
     */
    private function keepBrowser(): static
    {
        return $this->withCredentials()->withCookie(session()->getName(), session()->getId());
    }

    /**
     * @param string|null $method 認証方式
     */
    private function enableTwoFactor(?string $method = null): void
    {
        Setting::query()->updateOrCreate(
            ['key' => AdminTwoFactorSettingKey::Enabled->value],
            ['value' => '1', 'public_visible' => false],
        );
        if ($method === null) {
            return;
        }

        Setting::query()->updateOrCreate(
            ['key' => AdminTwoFactorSettingKey::Method->value],
            ['value' => $method, 'public_visible' => false],
        );
    }
}
