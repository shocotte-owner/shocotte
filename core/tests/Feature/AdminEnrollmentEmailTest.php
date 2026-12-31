<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Domain\Authorization\Enums\AdminAuthChallengeType;
use App\Domain\Authorization\Enums\AdminTwoFactorSettingKey;
use App\Domain\Authorization\Services\AdminAuthCodeMac;
use App\Domain\Setting\Services\AdminTwoFactorSettingsVersionService;
use App\Models\ActivityLog;
use App\Models\AdminAuthChallenge;
use App\Models\AdminTwoFactorCredential;
use App\Models\Setting;
use App\Models\User;
use App\Notifications\AdminEnrollmentEmailNotification;
use App\Notifications\AdminLoginEmailCodeNotification;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Notification;
use Tests\TestCase;

/**
 * 未登録 TOTP の登録メール本人確認。検証してもログインは完了しない
 */
final class AdminEnrollmentEmailTest extends TestCase
{
    use RefreshDatabase;

    /** 登録メールへコードを送り、応答と履歴には載せない */
    public function test_password_login_sends_a_code_without_logging_in(): void
    {
        Notification::fake();
        $this->enableTwoFactor();
        $admin = User::factory()->admin()->create([
            'password' => 'password123',
            'admin_locale' => 'en',
            'remember_token' => null,
        ]);

        $response = $this->postJson('/api/admin/login', [
            'email' => $admin->email,
            'password' => 'password123',
        ])->assertOk()
            ->assertJsonPath('status', 'enrollmentRequired')
            ->assertJsonPath('next', 'verifyEmail')
            ->assertJsonPath('user', null)
            ->assertJsonPath('method', 'totp');
        $this->assertIsString($response->json('resendAvailableAt'));
        $this->assertStringContainsString('no-store', (string) $response->headers->get('Cache-Control'));

        $code = $this->sentCode($admin);
        $mail = null;
        Notification::assertSentTo(
            $admin,
            AdminEnrollmentEmailNotification::class,
            function (AdminEnrollmentEmailNotification $notification) use ($admin, &$mail): bool {
                $mail = $notification->toMail($admin);

                return true;
            },
        );
        $this->assertNotNull($mail);
        $this->assertSame('Your admin verification code', $mail->subject);
        $this->assertStringContainsString($code, implode("\n", $mail->introLines));
        $this->assertStringContainsString('5', implode("\n", $mail->introLines));
        $this->assertStringNotContainsString($code, (string) $response->getContent());
        $this->assertStringNotContainsString($code, (string) ActivityLog::query()->get()->toJson());

        $challenge = AdminAuthChallenge::query()->firstOrFail();
        $this->assertSame(AdminAuthChallengeType::EnrollmentEmail, $challenge->type);
        $this->assertNotNull($challenge->code_hmac);
        $this->assertSame(1, $challenge->send_count);
        $this->assertNull($challenge->pending_secret);
        $this->assertSame(
            hash('sha256', mb_strtolower(trim($admin->email))),
            $challenge->destination_hash,
        );
        $this->assertSame(0, ActivityLog::query()->where('action', 'admin.login')->count());
        $this->assertNull($admin->fresh()->admin_session_key);
        $this->getJson('/api/auth/me')->assertJsonPath('user', null);
        $this->getJson('/api/admin/dashboard')->assertUnauthorized();
    }

    /** 正しいコードでもログインせず、TOTP 登録開始待ちになる */
    public function test_verified_email_waits_for_enrollment_and_rejects_replay(): void
    {
        Notification::fake();
        $this->enableTwoFactor();
        $admin = User::factory()->admin()->create(['password' => 'password123']);
        $this->postJson('/api/admin/login', [
            'email' => $admin->email,
            'password' => 'password123',
        ])->assertOk();
        $code = $this->sentCode($admin);
        $this->keepBrowser();

        $verified = $this->postJson('/api/admin/login/challenge/verify', ['code' => $code])
            ->assertOk()
            ->assertJsonPath('status', 'enrollmentRequired')
            ->assertJsonPath('next', 'startEnrollment')
            ->assertJsonPath('user', null)
            ->assertJsonPath('maskedDestination', null)
            ->assertJsonPath('resendAvailableAt', null);
        $this->assertStringContainsString('no-store', (string) $verified->headers->get('Cache-Control'));
        $this->assertStringNotContainsString($code, (string) $verified->getContent());
        $this->keepBrowser();

        $challenge = AdminAuthChallenge::query()->firstOrFail();
        $this->assertSame(AdminAuthChallengeType::TotpEnrollment, $challenge->type);
        $this->assertNull($challenge->code_hmac);
        $this->assertNull($challenge->pending_secret);
        $this->assertNull($challenge->consumed_at);
        $this->assertNotNull($challenge->destination_hash);
        $this->assertSame(0, AdminTwoFactorCredential::query()->count());
        $this->assertSame(0, ActivityLog::query()->where('action', 'admin.login')->count());
        $this->assertSame(1, ActivityLog::query()->where('action', 'admin.two_factor.enrollment_email_verified')->count());
        $this->assertStringNotContainsString($code, (string) ActivityLog::query()->get()->toJson());
        $this->assertNull($admin->fresh()->admin_session_key);
        $this->getJson('/api/auth/me')->assertOk()->assertJsonPath('user', null);
        $this->getJson('/api/admin/dashboard')->assertUnauthorized();
        $this->getJson('/api/admin/login/challenge')
            ->assertOk()
            ->assertJsonPath('next', 'startEnrollment');

        $this->postJson('/api/admin/login/challenge/verify', ['code' => $code])
            ->assertUnauthorized()
            ->assertJsonPath('errorCode', 'challengeNotFound');
        $this->assertNull($admin->fresh()->admin_session_key);
    }

    /** 先頭ゼロのコードは文字列のまま一致する */
    public function test_code_keeps_leading_zeros(): void
    {
        Notification::fake();
        $this->enableTwoFactor();
        $admin = User::factory()->admin()->create(['password' => 'password123']);
        $this->open($admin);
        $challenge = AdminAuthChallenge::query()->firstOrFail();
        $challenge->forceFill([
            'code_hmac' => app(AdminAuthCodeMac::class)->sign((string) $challenge->id, '000123'),
        ])->save();

        $this->postJson('/api/admin/login/challenge/verify', ['code' => '000123'])
            ->assertOk()
            ->assertJsonPath('next', 'startEnrollment');
        $this->assertSame(0, ActivityLog::query()->where('action', 'admin.login')->count());
    }

    /** 誤りと期限切れは失敗回数に入り、上限で要求を失効する */
    public function test_wrong_and_expired_codes_are_rejected_until_the_challenge_closes(): void
    {
        Notification::fake();
        $this->enableTwoFactor();
        $admin = User::factory()->admin()->create(['password' => 'password123']);
        $this->open($admin);
        $code = $this->sentCode($admin);

        $this->postJson('/api/admin/login/challenge/verify', ['code' => '111111'])
            ->assertUnprocessable()
            ->assertJsonPath('errorCode', 'invalidCode');
        $this->assertSame(1, AdminAuthChallenge::query()->value('failed_attempts'));
        $this->assertNull(AdminAuthChallenge::query()->value('consumed_at'));
        $this->assertStringNotContainsString('111111', (string) ActivityLog::query()->get()->toJson());

        $this->travel(301)->seconds();
        $this->postJson('/api/admin/login/challenge/verify', ['code' => $code])
            ->assertUnprocessable()
            ->assertJsonPath('errorCode', 'invalidCode');
        $this->assertNull(AdminAuthChallenge::query()->value('consumed_at'));

        $this->travelBack();
        Notification::fake();
        $this->open($admin);
        for ($attempt = 0; $attempt < 4; $attempt++) {
            $this->postJson('/api/admin/login/challenge/verify', ['code' => '222222'])
                ->assertUnprocessable();
        }
        $this->assertNull(AdminAuthChallenge::query()->latest('id')->value('consumed_at'));
        $this->postJson('/api/admin/login/challenge/verify', ['code' => '222222'])
            ->assertUnprocessable();
        $this->assertNotNull(AdminAuthChallenge::query()->latest('id')->value('consumed_at'));
        $this->assertSame(0, ActivityLog::query()->where('action', 'admin.login')->count());
    }

    /** 再送は間隔と回数を守り、直前のコードを無効にする */
    public function test_resend_waits_then_replaces_the_code_until_the_send_cap(): void
    {
        Notification::fake();
        config(['shocotte.admin_two_factor.email.max_sends' => 2]);
        $this->enableTwoFactor();
        $admin = User::factory()->admin()->create(['password' => 'password123']);
        $this->open($admin);
        $first = $this->sentCode($admin);

        $tooSoon = $this->postJson('/api/admin/login/challenge/resend')
            ->assertStatus(429)
            ->assertJsonPath('errorCode', 'resendTooSoon');
        $this->assertStringContainsString('no-store', (string) $tooSoon->headers->get('Cache-Control'));
        $this->assertSame(1, AdminAuthChallenge::query()->value('send_count'));

        $this->travel(60)->seconds();
        $resent = $this->postJson('/api/admin/login/challenge/resend')
            ->assertOk()
            ->assertJsonPath('status', 'enrollmentRequired')
            ->assertJsonPath('next', 'verifyEmail')
            ->assertJsonPath('user', null);
        $this->assertStringContainsString('no-store', (string) $resent->headers->get('Cache-Control'));
        $second = $this->sentCode($admin);
        $this->assertNotSame($first, $second);
        $this->assertSame(2, AdminAuthChallenge::query()->value('send_count'));
        $this->assertStringNotContainsString($second, (string) $resent->getContent());

        $this->postJson('/api/admin/login/challenge/verify', ['code' => $first])
            ->assertUnprocessable()
            ->assertJsonPath('errorCode', 'invalidCode');
        $this->postJson('/api/admin/login/challenge/verify', ['code' => $second])
            ->assertOk()
            ->assertJsonPath('next', 'startEnrollment');

        Notification::fake();
        $this->open($admin);
        $this->travel(60)->seconds();
        $this->postJson('/api/admin/login/challenge/resend')->assertOk();
        $this->travel(60)->seconds();
        $this->postJson('/api/admin/login/challenge/resend')
            ->assertStatus(429)
            ->assertJsonPath('errorCode', 'tooManyAttempts');
        $this->assertSame(2, AdminAuthChallenge::query()->latest('id')->value('send_count'));
    }

    /** 別ブラウザー、宛先変更、資格の変化ではコードを消費せず要求を失効する */
    public function test_other_browser_and_changed_identity_invalidate_without_a_wrong_code(): void
    {
        Notification::fake();
        config([
            'shocotte.admin_two_factor.password_attempts_per_identifier' => 30,
            'shocotte.admin_two_factor.password_attempts_per_ip' => 30,
        ]);
        $this->enableTwoFactor();
        $admin = User::factory()->admin()->create(['password' => 'password123']);
        $this->open($admin);
        $code = $this->sentCode($admin);
        $this->defaultCookies = [];
        $this->unencryptedCookies = [];
        $this->flushSession();
        $this->postJson('/api/admin/login/challenge/verify', ['code' => $code])
            ->assertUnauthorized()
            ->assertJsonPath('errorCode', 'challengeNotFound');
        $this->assertSame(0, AdminAuthChallenge::query()->value('failed_attempts'));

        $this->open($admin);
        $code = $this->sentCode($admin);
        $admin->update(['email' => 'moved-'.$admin->email]);
        $this->getJson('/api/admin/login/challenge')
            ->assertUnauthorized()
            ->assertJsonPath('errorCode', 'challengeNotFound');
        $this->assertNotNull(AdminAuthChallenge::query()->latest('id')->value('consumed_at'));
        $this->assertSame(0, AdminAuthChallenge::query()->latest('id')->value('failed_attempts'));

        $admin->update(['email' => str_replace('moved-', '', $admin->email)]);
        $this->open($admin);
        $code = $this->sentCode($admin);
        $admin->update(['email' => 'again-'.$admin->email]);
        $this->postJson('/api/admin/login/challenge/verify', ['code' => $code])
            ->assertForbidden()
            ->assertJsonPath('errorCode', 'adminLoginIneligible');
        $this->assertSame(0, AdminAuthChallenge::query()->latest('id')->value('failed_attempts'));
        $this->assertNotNull(AdminAuthChallenge::query()->latest('id')->value('consumed_at'));

        $admin->update(['email' => str_replace('again-', '', $admin->email)]);
        $this->open($admin);
        $code = $this->sentCode($admin);
        $admin->update(['password' => 'changed-password']);
        $this->postJson('/api/admin/login/challenge/verify', ['code' => $code])
            ->assertForbidden();
        $this->assertSame(0, AdminAuthChallenge::query()->latest('id')->value('failed_attempts'));

        $admin->update(['password' => 'password123']);
        $this->open($admin);
        $code = $this->sentCode($admin);
        $admin->forceFill(['admin_auth_version' => ((int) $admin->admin_auth_version) + 1])->save();
        $this->postJson('/api/admin/login/challenge/verify', ['code' => $code])->assertForbidden();

        $this->open($admin);
        $code = $this->sentCode($admin);
        app(AdminTwoFactorSettingsVersionService::class)->increment();
        $this->postJson('/api/admin/login/challenge/verify', ['code' => $code])->assertForbidden();

        $this->open($admin);
        $code = $this->sentCode($admin);
        $this->enableTwoFactor('email');
        $this->postJson('/api/admin/login/challenge/verify', ['code' => $code])->assertForbidden();
        $this->assertSame(0, ActivityLog::query()->where('action', 'admin.login')->count());
        $this->assertNull($admin->fresh()->admin_session_key);
    }

    /** 送信失敗でもログインさせず、使えるコードは残さない */
    public function test_failed_send_does_not_store_a_usable_code(): void
    {
        config([
            'mail.default' => 'smtp',
            'mail.mailers.smtp.host' => '127.0.0.1',
            'mail.mailers.smtp.port' => 1,
            'mail.mailers.smtp.timeout' => 1,
        ]);
        $this->enableTwoFactor();
        $admin = User::factory()->admin()->create(['password' => 'password123']);

        $this->postJson('/api/admin/login', [
            'email' => $admin->email,
            'password' => 'password123',
        ])->assertOk()
            ->assertJsonPath('status', 'enrollmentRequired')
            ->assertJsonPath('next', 'verifyEmail')
            ->assertJsonPath('user', null);

        $challenge = AdminAuthChallenge::query()->firstOrFail();
        $this->assertNull($challenge->code_hmac);
        $this->assertSame(0, $challenge->send_count);
        $this->assertNotNull($challenge->last_sent_at);
        $this->assertNotNull($challenge->destination_hash);
        $this->assertSame(0, ActivityLog::query()->where('action', 'admin.login')->count());
        $this->assertSame(1, ActivityLog::query()->where('action', 'admin.two_factor.notification_failed')->count());
        $this->getJson('/api/auth/me')->assertJsonPath('user', null);
    }

    /** 登録済み TOTP とメール方式では登録メールを送らず、再送もできない */
    public function test_enrolled_totp_and_email_method_cannot_resend_enrollment_mail(): void
    {
        Notification::fake();
        $this->enableTwoFactor();
        $admin = User::factory()->admin()->create(['password' => 'password123']);
        AdminTwoFactorCredential::query()->create([
            'user_id' => $admin->id,
            'secret' => 'JBSWY3DPEHPK3PXP',
            'confirmed_at' => now(),
        ]);
        $this->open($admin);
        $this->postJson('/api/admin/login/challenge/resend')
            ->assertForbidden()
            ->assertJsonPath('errorCode', 'resendUnavailable');
        $this->assertNull(AdminAuthChallenge::query()->value('consumed_at'));
        $this->assertNull(AdminAuthChallenge::query()->value('code_hmac'));

        $this->enableTwoFactor('email');
        $mailUser = User::factory()->admin()->create(['password' => 'password123']);
        $this->open($mailUser);
        $this->postJson('/api/admin/login/challenge/resend')
            ->assertStatus(429)
            ->assertJsonPath('errorCode', 'resendTooSoon');
        $this->assertNotNull(AdminAuthChallenge::query()->where('user_id', $mailUser->id)->value('code_hmac'));
        Notification::assertSentTo($mailUser, AdminLoginEmailCodeNotification::class);
    }

    /** 初回送信は検証の IP 回数を使わない。再送は使う */
    public function test_initial_send_does_not_spend_the_verify_ip_budget(): void
    {
        Notification::fake();
        config(['shocotte.admin_two_factor.verify_attempts_per_ip' => 1]);
        $this->enableTwoFactor();
        $admin = User::factory()->admin()->create(['password' => 'password123']);
        $this->open($admin);
        $this->postJson('/api/admin/login/challenge/verify', ['code' => '111111'])
            ->assertUnprocessable();
        $this->postJson('/api/admin/login/challenge/verify', ['code' => '111111'])
            ->assertStatus(429)
            ->assertJsonPath('errorCode', 'tooManyAttempts');

        config([
            'shocotte.admin_two_factor.verify_attempts_per_ip' => 1,
            'shocotte.admin_two_factor.email.resend_interval_seconds' => 0,
        ]);
        $this->withServerVariables(['REMOTE_ADDR' => '203.0.113.21']);
        $other = User::factory()->admin()->create(['password' => 'password123']);
        $this->open($other);
        $this->postJson('/api/admin/login/challenge/resend')->assertOk();
        $this->postJson('/api/admin/login/challenge/resend')
            ->assertStatus(429)
            ->assertJsonPath('errorCode', 'tooManyAttempts');
    }

    /**
     * @param User $user 対象
     */
    private function open(User $user): void
    {
        $this->postJson('/api/admin/login', [
            'email' => $user->email,
            'password' => 'password123',
        ])->assertOk();
        $this->keepBrowser();
    }

    /**
     * @param User $user 対象
     */
    private function sentCode(User $user): string
    {
        $code = '';
        Notification::assertSentTo(
            $user,
            AdminEnrollmentEmailNotification::class,
            function (AdminEnrollmentEmailNotification $notification) use (&$code): bool {
                $code = $notification->code;

                return preg_match('/\A\d{6}\z/', $notification->code) === 1;
            },
        );

        return $code;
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
