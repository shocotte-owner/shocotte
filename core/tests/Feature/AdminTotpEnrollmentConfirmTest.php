<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Domain\Authorization\Enums\AdminAuthChallengeType;
use App\Domain\Authorization\Enums\AdminTwoFactorSettingKey;
use App\Domain\Authorization\Services\AdminAuthCodeMac;
use App\Domain\Authorization\Services\AdminTotp;
use App\Models\ActivityLog;
use App\Models\AdminAuthChallenge;
use App\Models\AdminTwoFactorCredential;
use App\Models\AdminTwoFactorRecoveryCode;
use App\Models\Setting;
use App\Models\User;
use App\Notifications\AdminEnrollmentEmailNotification;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Notification;
use Tests\TestCase;

/**
 * 準備中 TOTP の確認。リカバリーコードは一度だけ出し、ログインは完了しない
 */
final class AdminTotpEnrollmentConfirmTest extends TestCase
{
    use RefreshDatabase;

    /** 一致したコードだけを一度表示し、資格情報は未確定のままにする */
    public function test_confirm_shows_recovery_codes_once_without_logging_in(): void
    {
        $admin = $this->startedAdmin();
        $secret = AdminAuthChallenge::query()->firstOrFail()->pending_secret;
        $this->assertIsString($secret);
        $code = app(AdminTotp::class)->currentCode($secret, now()->getTimestamp());

        $confirmed = $this->postJson('/api/admin/login/enrollment/confirm', ['code' => $code])
            ->assertOk()
            ->assertJsonPath('status', 'enrollmentRequired')
            ->assertJsonPath('next', 'acknowledgeEnrollment')
            ->assertJsonPath('user', null)
            ->assertJsonMissingPath('manualKey')
            ->assertJsonMissingPath('qrSvg');
        $this->assertStringContainsString('no-store', (string) $confirmed->headers->get('Cache-Control'));
        $codes = $confirmed->json('recoveryCodes');
        $this->assertIsArray($codes);
        $this->assertCount(10, $codes);
        foreach ($codes as $plain) {
            $this->assertIsString($plain);
            $this->assertSame(32, strlen($plain));
            $this->assertSame(1, preg_match('/\A[0-9a-f]{32}\z/', $plain));
        }

        $credential = AdminTwoFactorCredential::query()->firstOrFail();
        $this->assertNull($credential->confirmed_at);
        $this->assertSame($secret, $credential->secret);
        $this->assertNotNull($credential->last_used_step);
        $this->assertSame(10, AdminTwoFactorRecoveryCode::query()->count());
        $stored = AdminTwoFactorRecoveryCode::query()->pluck('code_hash')->all();
        $mac = app(AdminAuthCodeMac::class);
        foreach ($codes as $plain) {
            $this->assertContains($mac->hashHighEntropyCode($plain), $stored);
        }
        $this->assertNull(AdminAuthChallenge::query()->value('consumed_at'));
        $this->assertSame(AdminAuthChallengeType::TotpEnrollment, AdminAuthChallenge::query()->firstOrFail()->type);
        $this->assertSame(0, ActivityLog::query()->where('action', 'admin.login')->count());
        $logged = ActivityLog::query()->get()->toJson();
        $this->assertStringNotContainsString($secret, $logged);
        foreach ($codes as $plain) {
            $this->assertStringNotContainsString($plain, $logged);
        }
        $fresh = $admin->fresh();
        $this->assertInstanceOf(User::class, $fresh);
        $this->assertNull($fresh->admin_session_key);

        $this->getJson('/api/auth/me')->assertJsonPath('user', null);
        $this->getJson('/api/admin/dashboard')->assertUnauthorized();
        $this->getJson('/api/admin/login/challenge')
            ->assertOk()
            ->assertJsonPath('next', 'acknowledgeEnrollment')
            ->assertJsonMissingPath('recoveryCodes')
            ->assertJsonMissingPath('manualKey');
        $this->postJson('/api/admin/login/enrollment/confirm', ['code' => $code])
            ->assertForbidden()
            ->assertJsonPath('errorCode', 'adminLoginIneligible');
        $this->assertSame(10, AdminTwoFactorRecoveryCode::query()->count());
        $this->assertNull(AdminTwoFactorRecoveryCode::query()->value('used_at'));
        $this->postJson('/api/admin/login/challenge/verify', ['code' => $codes[0]])
            ->assertUnauthorized()
            ->assertJsonPath('errorCode', 'challengeNotFound');
        $this->assertNull(AdminTwoFactorRecoveryCode::query()->value('used_at'));

        $this->postJson('/api/admin/login/enrollment/start')
            ->assertOk()
            ->assertJsonPath('next', 'confirmEnrollment')
            ->assertJsonMissingPath('recoveryCodes');
        $this->assertSame(0, AdminTwoFactorCredential::query()->count());
        $this->assertSame(0, AdminTwoFactorRecoveryCode::query()->count());
    }

    /** 段階が違う要求は残し、不一致と資格変更は要求を閉じる */
    public function test_confirm_rejects_the_wrong_stage_and_changed_identity(): void
    {
        config([
            'shocotte.admin_two_factor.password_attempts_per_identifier' => 30,
            'shocotte.admin_two_factor.password_attempts_per_ip' => 30,
        ]);
        $admin = $this->verifiedAdmin();
        $this->postJson('/api/admin/login/enrollment/confirm', ['code' => '000000'])
            ->assertForbidden()
            ->assertJsonPath('errorCode', 'adminLoginIneligible');
        $this->assertNull(AdminAuthChallenge::query()->value('consumed_at'));
        $this->assertSame(0, AdminTwoFactorRecoveryCode::query()->count());

        $this->postJson('/api/admin/login/enrollment/start')->assertOk();
        $this->defaultCookies = [];
        $this->unencryptedCookies = [];
        $this->flushSession();
        $this->postJson('/api/admin/login/enrollment/confirm', ['code' => '000000'])
            ->assertUnauthorized();

        $this->verifiedAdmin($admin);
        $this->postJson('/api/admin/login/enrollment/start')->assertOk();
        $this->postJson('/api/admin/login/enrollment/confirm', ['code' => '000000'])
            ->assertUnprocessable()
            ->assertJsonPath('errorCode', 'invalidCode');
        $this->assertSame(0, AdminTwoFactorCredential::query()->count());
        $this->assertNull(AdminAuthChallenge::query()->latest('id')->value('consumed_at'));
        $this->assertSame(1, ActivityLog::query()->where('action', 'admin.two_factor.verification_failed')->count());

        for ($attempt = 0; $attempt < 4; $attempt++) {
            $this->postJson('/api/admin/login/enrollment/confirm', ['code' => '000000']);
        }
        $this->assertNotNull(AdminAuthChallenge::query()->latest('id')->value('consumed_at'));

        $admin->update(['password' => 'password123']);
        $this->verifiedAdmin($admin);
        $this->postJson('/api/admin/login/enrollment/start')->assertOk();
        $admin->update(['password' => 'changed-password']);
        $this->postJson('/api/admin/login/enrollment/confirm', ['code' => '000000'])->assertForbidden();
        $this->assertNotNull(AdminAuthChallenge::query()->latest('id')->value('consumed_at'));
        $this->assertSame(0, AdminTwoFactorRecoveryCode::query()->where('user_id', $admin->id)->count());
    }

    /** 登録確認は検証の IP 回数を使う */
    public function test_confirm_uses_the_verify_ip_budget(): void
    {
        config(['shocotte.admin_two_factor.verify_attempts_per_ip' => 3]);
        $this->startedAdmin();
        $this->postJson('/api/admin/login/enrollment/confirm', ['code' => '000000'])->assertUnprocessable();
        $this->postJson('/api/admin/login/enrollment/confirm', ['code' => '000000'])
            ->assertStatus(429)
            ->assertJsonPath('errorCode', 'tooManyAttempts');
    }

    /**
     * 秘密鍵の確認まで進んだ管理者
     */
    private function startedAdmin(): User
    {
        $admin = $this->verifiedAdmin();
        $this->postJson('/api/admin/login/enrollment/start')->assertOk();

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
        ]);
        $this->open($admin);
        $code = '';
        Notification::assertSentTo(
            $admin,
            AdminEnrollmentEmailNotification::class,
            function (AdminEnrollmentEmailNotification $notification) use (&$code): bool {
                $code = $notification->code;

                return true;
            },
        );
        $this->postJson('/api/admin/login/challenge/verify', ['code' => $code])
            ->assertOk()
            ->assertJsonPath('next', 'startEnrollment');
        $this->keepBrowser();

        return $admin;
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
