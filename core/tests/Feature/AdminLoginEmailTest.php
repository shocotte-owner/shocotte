<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Domain\Authorization\Enums\AdminTwoFactorSettingKey;
use App\Models\ActivityLog;
use App\Models\AdminAuthChallenge;
use App\Models\AdminTwoFactorRecoveryCode;
use App\Models\Setting;
use App\Models\User;
use App\Notifications\AdminLoginEmailCodeNotification;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Notification;
use Tests\TestCase;

/**
 * メール方式の確認コード、初回のリカバリーコード、保存確認
 */
final class AdminLoginEmailTest extends TestCase
{
    use RefreshDatabase;

    /** 初回はコード確認後にリカバリーコードを一度だけ出し、保存確認でログインする */
    public function test_first_email_login_shows_recovery_codes_until_acknowledge(): void
    {
        Notification::fake();
        $this->enableTwoFactor();
        $admin = User::factory()->admin()->create([
            'password' => 'password123',
            'remember_token' => null,
            'admin_locale' => 'ja',
        ]);

        $this->postJson('/api/admin/login', [
            'email' => $admin->email,
            'password' => 'password123',
            'remember' => true,
        ])->assertOk()
            ->assertJsonPath('status', 'challengeRequired')
            ->assertJsonPath('method', 'email')
            ->assertJsonPath('next', 'verifyCode')
            ->assertJsonPath('user', null)
            ->assertJsonMissingPath('recoveryCodes');
        $this->keepBrowser();

        $code = '';
        Notification::assertSentTo(
            $admin,
            AdminLoginEmailCodeNotification::class,
            function (AdminLoginEmailCodeNotification $notification) use (&$code): bool {
                $code = $notification->code;

                return true;
            },
        );
        $this->assertSame(0, ActivityLog::query()->where('action', 'admin.login')->count());
        $this->assertNotNull(AdminAuthChallenge::query()->value('code_hmac'));

        $verified = $this->postJson('/api/admin/login/challenge/verify', ['code' => $code])
            ->assertOk()
            ->assertJsonPath('status', 'enrollmentRequired')
            ->assertJsonPath('next', 'acknowledgeEnrollment');
        $codes = $verified->json('recoveryCodes');
        $this->assertCount(10, $codes);
        $this->assertSame(0, ActivityLog::query()->where('action', 'admin.login')->count());
        $this->assertNull(session('admin.session_key'));
        $this->keepBrowser();

        $this->getJson('/api/admin/login/challenge')
            ->assertOk()
            ->assertJsonPath('next', 'acknowledgeEnrollment')
            ->assertJsonMissingPath('recoveryCodes');

        $this->postJson('/api/admin/login/enrollment/acknowledge', ['remember' => true])
            ->assertOk()
            ->assertJsonPath('status', 'authenticated')
            ->assertJsonPath('user.email', $admin->email)
            ->assertHeader('Cache-Control', 'no-store, private');
        $this->keepBrowser();

        $admin->refresh();
        $this->assertSame('email', $admin->admin_session_auth_context);
        $this->assertNotNull($admin->remember_token);
        $this->assertSame(10, AdminTwoFactorRecoveryCode::query()->whereNull('used_at')->count());
        $this->assertSame(1, ActivityLog::query()->where('action', 'admin.login')->count());
        $this->getJson('/api/auth/me')->assertOk()->assertJsonPath('user.email', $admin->email);
    }

    /** 保存確認済みの再ログインは、メールコードだけで完了する */
    public function test_later_email_code_completes_login_without_new_recovery_codes(): void
    {
        Notification::fake();
        $this->enableTwoFactor();
        $admin = User::factory()->admin()->create([
            'password' => 'password123',
            'admin_session_auth_context' => 'email',
        ]);
        AdminTwoFactorRecoveryCode::query()->create([
            'user_id' => $admin->id,
            'code_hash' => hash('sha256', 'already-stored'),
        ]);

        $this->postJson('/api/admin/login', [
            'email' => $admin->email,
            'password' => 'password123',
        ])->assertOk()->assertJsonPath('next', 'verifyCode');
        $this->keepBrowser();
        $code = '';
        Notification::assertSentTo(
            $admin,
            AdminLoginEmailCodeNotification::class,
            function (AdminLoginEmailCodeNotification $notification) use (&$code): bool {
                $code = $notification->code;

                return true;
            },
        );

        $this->postJson('/api/admin/login/challenge/verify', ['code' => $code])
            ->assertOk()
            ->assertJsonPath('status', 'authenticated')
            ->assertJsonMissingPath('recoveryCodes');
        $this->assertSame(1, AdminTwoFactorRecoveryCode::query()->count());
    }

    /** 再生成後のセッションを次のリクエストへ渡す */
    private function keepBrowser(): static
    {
        return $this->withCredentials()->withCookie(session()->getName(), session()->getId());
    }

    /** メール方式の二段階認証を有効にする */
    private function enableTwoFactor(): void
    {
        Setting::query()->updateOrCreate(
            ['key' => AdminTwoFactorSettingKey::Enabled->value],
            ['value' => '1', 'public_visible' => false],
        );
        Setting::query()->updateOrCreate(
            ['key' => AdminTwoFactorSettingKey::Method->value],
            ['value' => 'email', 'public_visible' => false],
        );
    }
}
