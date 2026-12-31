<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Domain\Authorization\Enums\AdminTwoFactorSettingKey;
use App\Domain\Authorization\Services\AdminTotp;
use App\Models\ActivityLog;
use App\Models\AdminAuthChallenge;
use App\Models\AdminTwoFactorCredential;
use App\Models\AdminTwoFactorRecoveryCode;
use App\Models\Setting;
use App\Models\User;
use App\Notifications\AdminEnrollmentEmailNotification;
use App\Notifications\AdminTwoFactorEnrolledNotification;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Notifications\ChannelManager;
use Illuminate\Support\Facades\Notification;
use Tests\TestCase;

/**
 * リカバリーコードの保存確認後にだけ TOTP 登録とログインを完成する
 */
final class AdminTotpEnrollmentAcknowledgeTest extends TestCase
{
    use RefreshDatabase;

    /** 保存確認で資格情報を有効化し、コードはメールにも履歴にも出さない */
    public function test_acknowledge_activates_the_credential_and_completes_login(): void
    {
        Notification::fake();
        $admin = $this->confirmedAdmin();
        $secret = AdminTwoFactorCredential::query()->value('secret');
        $this->assertIsString($secret);
        $codes = AdminTwoFactorRecoveryCode::query()->where('user_id', $admin->id)->orderBy('id')->pluck('code_hash')->all();
        $this->assertCount(10, $codes);
        $this->assertNull(AdminTwoFactorCredential::query()->value('confirmed_at'));
        $this->assertNull($admin->fresh()?->admin_session_key);

        $done = $this->postJson('/api/admin/login/enrollment/acknowledge', ['remember' => true])
            ->assertOk()
            ->assertJsonPath('status', 'authenticated')
            ->assertJsonPath('user.email', $admin->email);
        $this->assertStringContainsString('no-store', (string) $done->headers->get('Cache-Control'));
        $this->assertNotNull(AdminTwoFactorCredential::query()->value('confirmed_at'));
        $this->assertNotNull(AdminAuthChallenge::query()->value('consumed_at'));
        $this->assertNull(AdminAuthChallenge::query()->value('pending_secret'));
        $this->assertSame(0, AdminTwoFactorRecoveryCode::query()->whereNotNull('used_at')->count());
        $this->assertSame(
            $codes,
            AdminTwoFactorRecoveryCode::query()->where('user_id', $admin->id)->orderBy('id')->pluck('code_hash')->all(),
        );
        $fresh = $admin->fresh();
        $this->assertInstanceOf(User::class, $fresh);
        $this->assertNotNull($fresh->admin_session_key);
        $this->assertNotNull($fresh->remember_token);
        $this->assertSame('totp', $fresh->admin_session_auth_context);
        $this->assertSame(1, ActivityLog::query()->where('action', 'admin.login')->count());
        $this->assertSame(1, ActivityLog::query()->where('action', 'admin.two_factor.enrolled')->count());
        $logged = ActivityLog::query()->get()->toJson();
        $this->assertStringNotContainsString($secret, $logged);
        Notification::assertSentTo(
            $admin,
            AdminTwoFactorEnrolledNotification::class,
            function (AdminTwoFactorEnrolledNotification $notification) use ($admin, $codes): bool {
                $mail = $notification->toMail($admin);
                $body = implode('', $mail->introLines);

                return $mail->subject === '管理画面の二段階認証を登録しました'
                    && ! str_contains($body, $codes[0]);
            },
        );

        $this->getJson('/api/auth/me')->assertJsonPath('user.email', $admin->email);
        $this->getJson('/api/admin/dashboard')->assertOk();
        $this->postJson('/api/admin/login/enrollment/acknowledge')
            ->assertUnauthorized()
            ->assertJsonPath('errorCode', 'challengeNotFound');
    }

    /** コード表示前の保存確認は要求を残し、ログインしない */
    public function test_acknowledge_before_codes_does_not_log_in(): void
    {
        $admin = $this->verifiedAdmin();
        $this->postJson('/api/admin/login/enrollment/start')->assertOk();
        $this->postJson('/api/admin/login/enrollment/acknowledge')
            ->assertForbidden()
            ->assertJsonPath('errorCode', 'adminLoginIneligible');
        $this->assertNull(AdminAuthChallenge::query()->value('consumed_at'));
        $this->assertNull(AdminTwoFactorCredential::query()->value('confirmed_at'));
        $this->assertSame(0, ActivityLog::query()->where('action', 'admin.login')->count());
        $this->getJson('/api/auth/me')->assertJsonPath('user', null);
        $this->assertNull($admin->fresh()?->admin_session_key);
    }

    /** 通知に失敗しても有効化とログインは戻さない */
    public function test_failed_enrollment_notice_stays_activated(): void
    {
        $mailer = $this->app->make(ChannelManager::class);
        $admin = $this->confirmedAdmin();
        Notification::swap($mailer);
        config([
            'mail.default' => 'smtp',
            'mail.mailers.smtp.host' => '127.0.0.1',
            'mail.mailers.smtp.port' => 1,
            'mail.mailers.smtp.timeout' => 1,
        ]);
        $this->postJson('/api/admin/login/enrollment/acknowledge')
            ->assertOk()
            ->assertJsonPath('status', 'authenticated');
        $this->assertNotNull(AdminTwoFactorCredential::query()->value('confirmed_at'));
        $this->assertSame(1, ActivityLog::query()->where('action', 'admin.two_factor.notification_failed')->count());
        $this->getJson('/api/auth/me')->assertJsonPath('user.email', $admin->email);
    }

    /**
     * リカバリーコード表示まで進んだ管理者
     */
    private function confirmedAdmin(): User
    {
        $admin = $this->verifiedAdmin();
        $started = $this->postJson('/api/admin/login/enrollment/start')->assertOk();
        $secret = $started->json('manualKey');
        $this->assertIsString($secret);
        $code = app(AdminTotp::class)->currentCode($secret, now()->getTimestamp());
        $this->postJson('/api/admin/login/enrollment/confirm', ['code' => $code])
            ->assertOk()
            ->assertJsonPath('next', 'acknowledgeEnrollment');

        return $admin;
    }

    /**
     * メール確認まで進んだ管理者
     *
     * @param  User|null $user 既存の管理者。省略時は作る
     */
    private function verifiedAdmin(?User $user = null): User
    {
        Notification::fake();
        $this->enableTwoFactor();
        $admin = $user ?? User::factory()->admin()->create([
            'password' => 'password123',
            'remember_token' => null,
            'admin_locale' => 'ja',
        ]);
        $this->postJson('/api/admin/login', [
            'email' => $admin->email,
            'password' => 'password123',
            'remember' => true,
        ])->assertOk();
        $this->keepBrowser();
        $code = '';
        Notification::assertSentTo(
            $admin,
            AdminEnrollmentEmailNotification::class,
            function (AdminEnrollmentEmailNotification $notification) use (&$code): bool {
                $code = $notification->code;

                return true;
            },
        );
        $this->postJson('/api/admin/login/challenge/verify', ['code' => $code])->assertOk();
        $this->keepBrowser();

        return $admin;
    }

    /**
     * JSON リクエストはセッション Cookie を自分では返さないので、同じブラウザーとして付け直す
     */
    private function keepBrowser(): static
    {
        return $this->withCredentials()->withCookie(session()->getName(), session()->getId());
    }

    /**
     * TOTP を有効にする
     */
    private function enableTwoFactor(): void
    {
        Setting::query()->updateOrCreate(
            ['key' => AdminTwoFactorSettingKey::Enabled->value],
            ['value' => '1', 'public_visible' => false],
        );
        Setting::query()->where('key', AdminTwoFactorSettingKey::Method->value)->delete();
    }
}
