<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Domain\Authorization\Enums\AdminTwoFactorSettingKey;
use App\Domain\Authorization\Services\AdminTotp;
use App\Domain\Setting\Services\AdminTwoFactorSettingsVersionService;
use App\Models\AdminTwoFactorCredential;
use App\Models\Setting;
use App\Models\User;
use App\Notifications\AdminLoginEmailCodeNotification;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Notification;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

/**
 * 認証設定を保存する前の再認証と変更先確認
 */
final class AdminTwoFactorSettingsConfirmTest extends TestCase
{
    use RefreshDatabase;

    /** 同じ Cookie セッションで確認要求を引き継ぐ */
    protected function setUp(): void
    {
        parent::setUp();
        session()->start();
        $this->withCredentials()->withCookie(session()->getName(), session()->getId());
    }

    /** 個人アクセストークンでは再認証できない */
    public function test_personal_access_token_cannot_reauthenticate(): void
    {
        Sanctum::actingAs(User::factory()->superuser()->create());

        $this->postJson('/api/admin/settings/two-factor/reauthenticate', [
            'password' => 'password',
        ])->assertForbidden()
            ->assertJsonPath('errorCode', 'cookieAuthRequired');
    }

    /** パスワード確認のあと、認証アプリを確認してから有効化できる */
    public function test_totp_destination_is_confirmed_before_enabling(): void
    {
        $admin = User::factory()->superuser()->create();
        $this->actingAs($admin);

        $this->postJson('/api/admin/settings/two-factor/reauthenticate', [
            'password' => 'password',
        ])->assertOk()->assertJsonPath('status', 'reauthenticated');

        $started = $this->postJson('/api/admin/settings/two-factor/destination', [
            'method' => 'totp',
        ])->assertOk()->assertJsonPath('status', 'enrollment');
        $secret = $started->json('manualKey');
        self::assertIsString($secret);
        self::assertStringContainsString('<svg', (string) $started->json('qrSvg'));

        $code = app(AdminTotp::class)->currentCode($secret, time());
        $confirmed = $this->postJson('/api/admin/settings/two-factor/destination/confirm', [
            'code' => $code,
        ])->assertOk()->assertJsonPath('status', 'recoveryCodes');
        self::assertCount(10, $confirmed->json('recoveryCodes'));

        $this->postJson('/api/admin/settings/two-factor/destination/acknowledge')
            ->assertOk()
            ->assertJsonPath('status', 'destinationConfirmed');

        $this->putJson('/api/admin/settings', [
            'settings' => [
                'adminTwoFactorEnabled' => '1',
                'adminTwoFactorMethod' => 'totp',
            ],
        ])->assertOk();

        $credential = AdminTwoFactorCredential::query()->where('user_id', $admin->id)->firstOrFail();
        self::assertNotNull($credential->confirmed_at);
        self::assertSame($secret, $credential->secret);
        self::assertSame('1', Setting::query()->where('key', AdminTwoFactorSettingKey::Enabled->value)->value('value'));
        self::assertSame(1, app(AdminTwoFactorSettingsVersionService::class)->current());
    }

    /** メールの受信確認のあとで方式を有効化できる */
    public function test_email_destination_is_confirmed_before_enabling(): void
    {
        Notification::fake();
        $admin = User::factory()->superuser()->create();
        $this->actingAs($admin);

        $this->postJson('/api/admin/settings/two-factor/reauthenticate', [
            'password' => 'password',
        ])->assertOk();
        $this->postJson('/api/admin/settings/two-factor/destination', [
            'method' => 'email',
        ])->assertOk()->assertJsonPath('status', 'codeRequired');

        $code = null;
        Notification::assertSentTo($admin, AdminLoginEmailCodeNotification::class, function (AdminLoginEmailCodeNotification $notification) use (&$code): bool {
            $code = $notification->code;

            return true;
        });
        self::assertIsString($code);

        $this->postJson('/api/admin/settings/two-factor/destination/confirm', [
            'code' => $code,
        ])->assertOk()->assertJsonPath('status', 'recoveryCodes');
        $this->postJson('/api/admin/settings/two-factor/destination/acknowledge')
            ->assertOk()->assertJsonPath('status', 'destinationConfirmed');

        $this->putJson('/api/admin/settings', [
            'settings' => [
                'adminTwoFactorEnabled' => '1',
                'adminTwoFactorMethod' => 'email',
            ],
        ])->assertOk();

        self::assertSame('email', Setting::query()->where('key', AdminTwoFactorSettingKey::Method->value)->value('value'));
        self::assertNull(AdminTwoFactorCredential::query()->where('user_id', $admin->id)->first());
    }

    /** 再認証の前に変更先確認は始められない */
    public function test_destination_requires_reauth(): void
    {
        $this->actingAs(User::factory()->superuser()->create());

        $this->postJson('/api/admin/settings/two-factor/destination', [
            'method' => 'totp',
        ])->assertForbidden()->assertJsonPath('errorCode', 'reauthRequired');
    }
}
