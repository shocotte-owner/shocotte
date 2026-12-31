<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Domain\Authorization\Enums\AdminTwoFactorSettingKey;
use App\Domain\Authorization\Services\AdminAuthCodeMac;
use App\Domain\Authorization\Services\AdminTotp;
use App\Domain\Setting\Services\AdminTwoFactorSettingsVersionService;
use App\Models\ActivityLog;
use App\Models\AdminAuthChallenge;
use App\Models\AdminTwoFactorCredential;
use App\Models\AdminTwoFactorRecoveryCode;
use App\Models\Setting;
use App\Models\User;
use App\Notifications\AdminEnrollmentEmailNotification;
use App\Notifications\AdminTwoFactorRecoveryCodeUsedNotification;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Notification;
use Tests\TestCase;

/**
 * 登録済み TOTP と本人用リカバリーコードの検証
 */
final class AdminLoginChallengeVerifyTest extends TestCase
{
    use RefreshDatabase;

    /** 登録済み TOTP でログインが完了し、同じステップは二度使えない */
    public function test_enrolled_totp_completes_login_and_rejects_the_used_step(): void
    {
        $this->travelTo('2026-10-23 12:00:00');
        $this->enableTwoFactor();
        $admin = User::factory()->admin()->create([
            'password' => 'password123',
            'remember_token' => null,
        ]);
        $secret = 'JBSWY3DPEHPK3PXP';
        AdminTwoFactorCredential::query()->create([
            'user_id' => $admin->id,
            'secret' => $secret,
            'confirmed_at' => now(),
        ]);
        $code = app(AdminTotp::class)->currentCode($secret, now()->getTimestamp());

        $this->postJson('/api/admin/login', [
            'email' => $admin->email,
            'password' => 'password123',
            'remember' => true,
        ])->assertOk()->assertJsonPath('status', 'challengeRequired');
        $this->keepBrowser();

        $verified = $this->postJson('/api/admin/login/challenge/verify', ['code' => $code])
            ->assertOk()
            ->assertJsonPath('status', 'authenticated')
            ->assertJsonPath('user.email', $admin->email);
        $this->assertStringContainsString('no-store', (string) $verified->headers->get('Cache-Control'));

        $fresh = $admin->fresh();
        $this->assertSame('totp', $fresh->admin_session_auth_context);
        $this->assertNotNull($fresh->remember_token);
        $this->assertNotNull(AdminTwoFactorCredential::query()->where('user_id', $admin->id)->value('last_used_step'));
        $this->assertNotNull(AdminAuthChallenge::query()->value('consumed_at'));
        $this->assertSame(1, ActivityLog::query()->where('action', 'admin.login')->count());
        $this->assertStringNotContainsString($code, (string) ActivityLog::query()->latest('id')->first()?->toJson());
        $this->getJson('/api/auth/me')->assertJsonPath('user.email', $admin->email);
        $this->getJson('/api/admin/dashboard')->assertOk();

        $this->postJson('/api/auth/logout')->assertOk();
        $this->postJson('/api/admin/login', [
            'email' => $admin->email,
            'password' => 'password123',
        ])->assertOk();
        $this->keepBrowser();
        $this->postJson('/api/admin/login/challenge/verify', ['code' => $code])
            ->assertUnprocessable()
            ->assertJsonPath('errorCode', 'invalidCode');
        $this->getJson('/api/auth/me')->assertJsonPath('user', null);
    }

    /** リカバリーコードは一度だけ消費し、失敗した通知は消費を戻さない */
    public function test_recovery_code_is_single_use_and_a_failed_notice_stays_consumed(): void
    {
        $this->enableTwoFactor();
        $admin = User::factory()->admin()->create([
            'password' => 'password123',
            'admin_locale' => 'en',
            'remember_token' => null,
        ]);
        AdminTwoFactorCredential::query()->create([
            'user_id' => $admin->id,
            'secret' => 'JBSWY3DPEHPK3PXP',
            'confirmed_at' => now(),
        ]);
        $plain = 'recovery-plain-token';
        AdminTwoFactorRecoveryCode::query()->create([
            'user_id' => $admin->id,
            'code_hash' => app(AdminAuthCodeMac::class)->hashHighEntropyCode($plain),
        ]);
        config([
            'mail.default' => 'smtp',
            'mail.mailers.smtp.host' => '127.0.0.1',
            'mail.mailers.smtp.port' => 1,
            'mail.mailers.smtp.timeout' => 1,
        ]);
        $this->openChallenge($admin);
        $this->postJson('/api/admin/login/challenge/verify', ['code' => $plain])
            ->assertOk()
            ->assertJsonPath('status', 'authenticated');
        $this->assertNotNull(AdminTwoFactorRecoveryCode::query()->where('user_id', $admin->id)->value('used_at'));
        $this->assertSame(1, ActivityLog::query()->where('action', 'admin.two_factor.notification_failed')->count());
        $this->assertSame('totp', $admin->fresh()->admin_session_auth_context);
        $this->getJson('/api/auth/me')->assertJsonPath('user.email', $admin->email);

        $this->postJson('/api/auth/logout')->assertOk();
        $this->openChallenge($admin);
        $this->postJson('/api/admin/login/challenge/verify', ['code' => $plain])
            ->assertUnprocessable()
            ->assertJsonPath('errorCode', 'invalidCode');

        config(['mail.default' => 'array']);
        $second = 'recovery-plain-token-2';
        AdminTwoFactorRecoveryCode::query()->create([
            'user_id' => $admin->id,
            'code_hash' => app(AdminAuthCodeMac::class)->hashHighEntropyCode($second),
        ]);
        Notification::fake();
        $this->openChallenge($admin);
        $this->postJson('/api/admin/login/challenge/verify', ['code' => $second])
            ->assertOk()
            ->assertJsonPath('status', 'authenticated');
        Notification::assertSentTo(
            $admin,
            AdminTwoFactorRecoveryCodeUsedNotification::class,
            function (AdminTwoFactorRecoveryCodeUsedNotification $notification) use ($admin, $second): bool {
                $mail = $notification->toMail($admin);

                return $mail->subject === 'An admin recovery code was used'
                    && ! str_contains(implode('', $mail->introLines), $second);
            },
        );
        $this->assertSame(2, ActivityLog::query()->where('action', 'admin.two_factor.recovery_code_used')->count());
        $logged = ActivityLog::query()->where('action', 'admin.two_factor.recovery_code_used')->get()->toJson();
        $this->assertStringNotContainsString($plain, $logged);
        $this->assertStringNotContainsString($second, $logged);
    }

    /** 連続失敗で要求を閉じ、パスワード変更や版の変化ではコードを消費しない */
    public function test_failures_close_the_challenge_and_ineligible_states_do_not_burn_a_code(): void
    {
        $this->travelTo('2026-10-23 12:00:00');
        $this->enableTwoFactor();
        $admin = User::factory()->admin()->create(['password' => 'password123']);
        $secret = 'JBSWY3DPEHPK3PXP';
        AdminTwoFactorCredential::query()->create([
            'user_id' => $admin->id,
            'secret' => $secret,
            'confirmed_at' => now(),
        ]);
        $plain = 'recovery-kept';
        AdminTwoFactorRecoveryCode::query()->create([
            'user_id' => $admin->id,
            'code_hash' => hash('sha256', $plain),
        ]);
        $code = app(AdminTotp::class)->currentCode($secret, now()->getTimestamp());

        $this->openChallenge($admin);
        $this->postJson('/api/admin/login/challenge/verify', ['code' => 123456])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['code']);
        $this->assertNull(AdminAuthChallenge::query()->value('consumed_at'));

        config(['shocotte.admin_two_factor.email.max_failures' => 5]);
        for ($attempt = 0; $attempt < 4; $attempt++) {
            $this->postJson('/api/admin/login/challenge/verify', ['code' => '000000'])
                ->assertUnprocessable()
                ->assertJsonPath('errorCode', 'invalidCode');
        }
        $this->assertNull(AdminAuthChallenge::query()->value('consumed_at'));
        $this->postJson('/api/admin/login/challenge/verify', ['code' => '000000'])
            ->assertUnprocessable();
        $this->assertNotNull(AdminAuthChallenge::query()->value('consumed_at'));
        $this->assertNull(AdminTwoFactorCredential::query()->value('last_used_step'));
        $this->assertSame(0, ActivityLog::query()->where('action', 'admin.login')->count());

        $this->openChallenge($admin);
        $admin->update(['password' => 'changed-password']);
        $this->postJson('/api/admin/login/challenge/verify', ['code' => $plain])
            ->assertForbidden()
            ->assertJsonPath('errorCode', 'adminLoginIneligible');
        $this->assertNull(AdminTwoFactorRecoveryCode::query()->value('used_at'));
        $this->assertNotNull(AdminAuthChallenge::query()->latest('id')->value('consumed_at'));

        $admin->update(['password' => 'password123']);
        $this->openChallenge($admin);
        $admin->update(['login_disabled' => true]);
        $this->postJson('/api/admin/login/challenge/verify', ['code' => $code])
            ->assertForbidden();
        $this->assertNull(AdminTwoFactorCredential::query()->value('last_used_step'));

        $admin->update(['login_disabled' => false]);
        $this->openChallenge($admin);
        $admin->forceFill(['admin_auth_version' => ((int) $admin->admin_auth_version) + 1])->save();
        $this->postJson('/api/admin/login/challenge/verify', ['code' => $code])
            ->assertForbidden();

        $this->openChallenge($admin);
        app(AdminTwoFactorSettingsVersionService::class)->increment();
        $this->postJson('/api/admin/login/challenge/verify', ['code' => $code])
            ->assertForbidden();
        $this->assertNull(AdminTwoFactorRecoveryCode::query()->value('used_at'));
    }

    /** ユーザーと IP の回数、別ブラウザー、未登録要求とメール方式は完了しない */
    public function test_limits_other_browser_and_non_totp_challenges_are_rejected(): void
    {
        $this->enableTwoFactor();
        $admin = User::factory()->admin()->create(['password' => 'password123']);
        AdminTwoFactorCredential::query()->create([
            'user_id' => $admin->id,
            'secret' => 'JBSWY3DPEHPK3PXP',
            'confirmed_at' => now(),
        ]);

        config([
            'shocotte.admin_two_factor.user_failure_limit' => 2,
            'shocotte.admin_two_factor.verify_attempts_per_ip' => 60,
        ]);
        $this->openChallenge($admin);
        $this->postJson('/api/admin/login/challenge/verify', ['code' => '000000'])->assertUnprocessable();
        $this->postJson('/api/admin/login/challenge/verify', ['code' => '000000'])->assertUnprocessable();
        $this->postJson('/api/admin/login/challenge/verify', ['code' => '000000'])
            ->assertStatus(429)
            ->assertJsonPath('errorCode', 'tooManyAttempts');

        config([
            'shocotte.admin_two_factor.user_failure_limit' => 10,
            'shocotte.admin_two_factor.verify_attempts_per_ip' => 1,
        ]);
        $this->withServerVariables(['REMOTE_ADDR' => '203.0.113.8']);
        $other = User::factory()->admin()->create(['password' => 'password123']);
        AdminTwoFactorCredential::query()->create([
            'user_id' => $other->id,
            'secret' => 'JBSWY3DPEHPK3PXP',
            'confirmed_at' => now(),
        ]);
        $this->openChallenge($other);
        $this->postJson('/api/admin/login/challenge/verify', ['code' => '000000'])->assertUnprocessable();
        $this->postJson('/api/admin/login/challenge/verify', ['code' => '000000'])->assertStatus(429);

        config(['shocotte.admin_two_factor.verify_attempts_per_ip' => 60]);
        $this->defaultCookies = [];
        $this->unencryptedCookies = [];
        $this->flushSession();
        $this->postJson('/api/admin/login/challenge/verify', ['code' => '000000'])
            ->assertUnauthorized()
            ->assertJsonPath('errorCode', 'challengeNotFound');

        $this->enableTwoFactor('email');
        $mailUser = User::factory()->admin()->create(['password' => 'password123']);
        $this->openChallenge($mailUser);
        $this->postJson('/api/admin/login/challenge/verify', ['code' => '000000'])
            ->assertUnprocessable()
            ->assertJsonPath('errorCode', 'invalidCode');
        $this->assertSame(0, ActivityLog::query()->where('action', 'admin.login')->where('user_id', $mailUser->id)->count());

        Notification::fake();
        $this->enableTwoFactor();
        $pending = User::factory()->admin()->create(['password' => 'password123']);
        $this->openChallenge($pending);
        $sent = '000000';
        Notification::assertSentTo(
            $pending,
            AdminEnrollmentEmailNotification::class,
            function (AdminEnrollmentEmailNotification $notification) use (&$sent): bool {
                $sent = $notification->code;

                return true;
            },
        );
        $this->postJson('/api/admin/login/challenge/verify', [
            'code' => $sent === '111111' ? '000000' : '111111',
        ])->assertUnprocessable()
            ->assertJsonPath('errorCode', 'invalidCode');
        $this->assertSame(0, ActivityLog::query()->where('action', 'admin.login')->count());
        $this->getJson('/api/auth/me')->assertJsonPath('user', null);
    }

    /**
     * @param User   $user     対象
     * @param string $password パスワード
     */
    private function openChallenge(User $user, string $password = 'password123'): void
    {
        $this->postJson('/api/admin/login', [
            'email' => $user->email,
            'password' => $password,
        ])->assertOk();
        $this->keepBrowser();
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
            Setting::query()->where('key', AdminTwoFactorSettingKey::Method->value)->delete();

            return;
        }

        Setting::query()->updateOrCreate(
            ['key' => AdminTwoFactorSettingKey::Method->value],
            ['value' => $method, 'public_visible' => false],
        );
    }
}
