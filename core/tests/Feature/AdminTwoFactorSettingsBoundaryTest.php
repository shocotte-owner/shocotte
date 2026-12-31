<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Domain\Authorization\Dto\AdminSessionAuthProof;
use App\Domain\Authorization\Enums\AdminAuthChallengeType;
use App\Domain\Authorization\Enums\AdminSessionAuthCondition;
use App\Domain\Authorization\Enums\AdminTwoFactorSettingKey;
use App\Domain\Authorization\Services\AdminTotp;
use App\Domain\Setting\Services\AdminTwoFactorSettingsPreparation;
use App\Models\AdminAuthChallenge;
use App\Models\AdminTwoFactorCredential;
use App\Models\AdminTwoFactorRecoveryCode;
use App\Models\Setting;
use App\Models\User;
use App\Notifications\AdminLoginEmailCodeNotification;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Notification;
use Tests\TestCase;

/** 設定変更前の期限・準備情報・救済条件を検証する */
final class AdminTwoFactorSettingsBoundaryTest extends TestCase
{
    use RefreshDatabase;

    /** 同じ Cookie セッションで確認要求を引き継ぐ */
    protected function setUp(): void
    {
        parent::setUp();
        session()->start();
        $this->withCredentials()->withCookie(session()->getName(), session()->getId());
    }

    /** 期限切れの変更先メールを受理しない */
    public function test_expired_destination_email_must_not_confirm(): void
    {
        Notification::fake();
        $this->actingAs(User::factory()->superuser()->create());
        $this->postJson('/api/admin/settings/two-factor/reauthenticate', ['password' => 'password'])->assertOk();
        $this->postJson('/api/admin/settings/two-factor/destination', ['method' => 'email'])->assertOk();
        $code = $this->emailCode();
        AdminAuthChallenge::query()->update(['expires_at' => now()->subMinute()]);
        $response = $this->postJson('/api/admin/settings/two-factor/destination/confirm', ['code' => $code]);
        $response->assertForbidden();
        self::assertNotSame('destinationConfirmed', $response->json('status'), 'Expired email challenge was accepted');
    }

    /** 期限切れの TOTP 登録準備を受理しない */
    public function test_expired_totp_preparation_must_not_confirm(): void
    {
        $this->actingAs(User::factory()->superuser()->create());
        $this->postJson('/api/admin/settings/two-factor/reauthenticate', ['password' => 'password'])->assertOk();
        $started = $this->postJson('/api/admin/settings/two-factor/destination', ['method' => 'totp'])->assertOk();
        $code = app(AdminTotp::class)->currentCode($started->json('manualKey'), time());
        AdminAuthChallenge::query()->update(['expires_at' => now()->subMinute()]);
        $response = $this->postJson('/api/admin/settings/two-factor/destination/confirm', ['code' => $code]);
        $response->assertForbidden();
        self::assertNotSame('recoveryCodes', $response->json('status'), 'Expired TOTP preparation was accepted');
    }

    /** 設定保存前に既存のリカバリーコードを消さない */
    public function test_starting_a_destination_must_keep_existing_recovery_codes_until_save(): void
    {
        $actor = User::factory()->superuser()->create();
        $this->actingAs($actor);
        $existing = AdminTwoFactorRecoveryCode::query()->create(['user_id' => $actor->id, 'code_hash' => hash('sha256', 'review-code')]);
        $this->postJson('/api/admin/settings/two-factor/reauthenticate', ['password' => 'password'])->assertOk();
        $this->postJson('/api/admin/settings/two-factor/destination', ['method' => 'totp'])->assertOk();
        self::assertTrue(AdminTwoFactorRecoveryCode::query()->whereKey($existing->id)->exists(), 'Existing recovery code deleted before settings save');
    }

    /** パスワードだけでは追加認証の有効時間を延長しない */
    public function test_password_only_must_not_keep_renewing_additional_auth_timestamp(): void
    {
        $this->activeActor(AdminSessionAuthCondition::Totp, true, false);
        $this->postJson('/api/admin/settings/two-factor/reauthenticate', ['password' => 'password'])->assertOk();
        $this->travel(4)->minutes();
        $this->postJson('/api/admin/settings/two-factor/reauthenticate', ['password' => 'password'])->assertOk();
        $this->travel(4)->minutes();
        $response = $this->postJson('/api/admin/settings/two-factor/reauthenticate', ['password' => 'password']);
        self::assertNotSame('reauthenticated', $response->json('status'), 'Password-only confirmation extended factor freshness beyond original five minutes');
    }

    /** 環境変数による本人救済に失った TOTP を要求しない */
    public function test_superuser_environment_recovery_must_not_demand_lost_totp_after_five_minutes(): void
    {
        config(['shocotte.admin_two_factor.superuser_disabled' => true]);
        $this->activeActor(AdminSessionAuthCondition::SuperuserEnvironment, true, true);
        $this->postJson('/api/admin/settings/two-factor/reauthenticate', ['password' => 'password'])
            ->assertOk()->assertJsonPath('status', 'reauthenticated');
    }

    /** 期限切れの現在の認証メールを受理しない */
    public function test_expired_current_email_must_not_reauthenticate(): void
    {
        Notification::fake();
        $this->activeActor(AdminSessionAuthCondition::Email, true, true);
        $this->postJson('/api/admin/settings/two-factor/reauthenticate', ['password' => 'password'])
            ->assertOk()->assertJsonPath('status', 'codeRequired');
        $code = $this->emailCode();
        AdminAuthChallenge::query()->update(['expires_at' => now()->subMinute()]);
        $response = $this->postJson('/api/admin/settings/two-factor/reauthenticate', ['password' => 'password', 'code' => $code]);
        $response->assertForbidden();
        self::assertNotSame('reauthenticated', $response->json('status'), 'Expired current-factor email was accepted');
    }

    /** 初回メール有効化ではコード保存確認後だけ本保存する */
    public function test_first_email_activation_must_not_finish_without_recovery_codes(): void
    {
        Notification::fake();
        $actor = User::factory()->superuser()->create();
        $this->actingAs($actor);
        $this->postJson('/api/admin/settings/two-factor/reauthenticate', ['password' => 'password'])->assertOk();
        $this->postJson('/api/admin/settings/two-factor/destination', ['method' => 'email'])->assertOk();
        $confirmed = $this->postJson('/api/admin/settings/two-factor/destination/confirm', ['code' => $this->emailCode()])
            ->assertOk()->assertJsonPath('status', 'recoveryCodes');
        self::assertCount(10, $confirmed->json('recoveryCodes'));
        self::assertSame(0, AdminTwoFactorRecoveryCode::query()->count());
        $this->putJson('/api/admin/settings', ['settings' => ['adminTwoFactorEnabled' => '1', 'adminTwoFactorMethod' => 'email']])->assertUnprocessable();
        $this->postJson('/api/admin/settings/two-factor/destination/acknowledge')->assertOk()->assertJsonPath('status', 'destinationConfirmed');
        $this->putJson('/api/admin/settings', ['settings' => ['adminTwoFactorEnabled' => '1', 'adminTwoFactorMethod' => 'email']])->assertOk();
        self::assertGreaterThan(0, AdminTwoFactorRecoveryCode::query()->where('user_id', $actor->id)->count(), 'Email activation completed with no recovery codes issued');
    }

    /** メールコードの期限は要求全体の期限とは別に判定する */
    public function test_mail_code_expires_before_the_challenge(): void
    {
        Notification::fake();
        $this->actingAs(User::factory()->superuser()->create());
        $this->postJson('/api/admin/settings/two-factor/reauthenticate', ['password' => 'password'])->assertOk();
        $this->postJson('/api/admin/settings/two-factor/destination', ['method' => 'email'])->assertOk();
        $code = $this->emailCode();
        AdminAuthChallenge::query()->update(['last_sent_at' => now()->subSeconds(301)]);
        $this->postJson('/api/admin/settings/two-factor/destination/confirm', ['code' => $code])->assertForbidden();
    }

    /** 要求の本人・ブラウザー・認証世代・設定版・用途の食い違いを拒否する */
    public function test_destination_rejects_changed_request_bindings(): void
    {
        Notification::fake();
        $this->actingAs(User::factory()->superuser()->create());
        $this->postJson('/api/admin/settings/two-factor/reauthenticate', ['password' => 'password'])->assertOk();
        $this->postJson('/api/admin/settings/two-factor/destination', ['method' => 'email'])->assertOk();
        $code = $this->emailCode();
        $challenge = AdminAuthChallenge::query()->firstOrFail();
        foreach ([['session_id' => 'different-browser'], ['admin_auth_version' => 999], ['settings_version' => 999], ['type' => AdminAuthChallengeType::Login], ['credentials_fingerprint' => str_repeat('0', 64)], ['destination_hash' => str_repeat('0', 64)]] as $changed) {
            $before = $challenge->getAttributes();
            $challenge->forceFill($changed)->save();
            $this->postJson('/api/admin/settings/two-factor/destination/confirm', ['code' => $code])->assertForbidden();
            $challenge->setRawAttributes($before)->save();
        }
    }

    /** 誤コードの上限後は正しいコードも受理しない */
    public function test_failed_mail_attempts_close_the_request(): void
    {
        Notification::fake();
        $this->actingAs(User::factory()->superuser()->create());
        $this->postJson('/api/admin/settings/two-factor/reauthenticate', ['password' => 'password'])->assertOk();
        $this->postJson('/api/admin/settings/two-factor/destination', ['method' => 'email'])->assertOk();
        $code = $this->emailCode();
        $wrong = $code === '000000' ? '000001' : '000000';
        for ($index = 0; $index < 5; $index++) {
            $this->postJson('/api/admin/settings/two-factor/destination/confirm', ['code' => $wrong])->assertUnprocessable();
        }
        $this->postJson('/api/admin/settings/two-factor/destination/confirm', ['code' => $code])->assertForbidden();
        self::assertSame(5, AdminAuthChallenge::query()->firstOrFail()->failed_attempts);
    }

    /** 保存失敗では認証情報を確定せず、正しい保存でだけ表示したコードを有効にする */
    public function test_credentials_and_codes_are_only_persisted_by_a_successful_save(): void
    {
        $actor = User::factory()->superuser()->create();
        $this->actingAs($actor);
        $this->postJson('/api/admin/settings/two-factor/reauthenticate', ['password' => 'password'])->assertOk();
        $started = $this->postJson('/api/admin/settings/two-factor/destination', ['method' => 'totp'])->assertOk();
        $secret = $started->json('manualKey');
        $code = app(AdminTotp::class)->currentCode($secret, now()->getTimestamp());
        $codes = $this->postJson('/api/admin/settings/two-factor/destination/confirm', ['code' => $code])->assertOk()->json('recoveryCodes');
        $this->postJson('/api/admin/settings/two-factor/destination/acknowledge')->assertOk();
        $this->putJson('/api/admin/settings', ['settings' => ['adminTwoFactorEnabled' => '1', 'adminTwoFactorMethod' => 'sms']])->assertUnprocessable();
        self::assertSame(0, AdminTwoFactorCredential::query()->count());
        self::assertSame(0, AdminTwoFactorRecoveryCode::query()->count());
        $this->putJson('/api/admin/settings', ['settings' => ['adminTwoFactorEnabled' => '1', 'adminTwoFactorMethod' => 'totp']])->assertOk();
        self::assertSame($secret, AdminTwoFactorCredential::query()->firstOrFail()->secret);
        foreach ($codes as $plain) {
            self::assertTrue(AdminTwoFactorRecoveryCode::query()->where('code_hash', hash('sha256', $plain))->exists());
        }
    }

    /** 期限切れの登録準備はコード保管確認によって復活しない */
    public function test_acknowledge_cannot_revive_an_expired_preparation(): void
    {
        $this->actingAs(User::factory()->superuser()->create());
        $this->postJson('/api/admin/settings/two-factor/reauthenticate', ['password' => 'password'])->assertOk();
        $started = $this->postJson('/api/admin/settings/two-factor/destination', ['method' => 'totp'])->assertOk();
        $code = app(AdminTotp::class)->currentCode($started->json('manualKey'), now()->getTimestamp());
        $this->postJson('/api/admin/settings/two-factor/destination/confirm', ['code' => $code])->assertOk();
        AdminAuthChallenge::query()->update(['expires_at' => now()->subMinute()]);
        $this->postJson('/api/admin/settings/two-factor/destination/acknowledge')->assertForbidden();
        self::assertSame(0, AdminTwoFactorCredential::query()->count());
        self::assertSame(0, AdminTwoFactorRecoveryCode::query()->count());
    }

    /** 確認済みの TOTP 要求はセッション内の準備情報が消えても再検証しない */
    public function test_verified_totp_request_cannot_reissue_recovery_codes(): void
    {
        $this->actingAs(User::factory()->superuser()->create());
        $this->postJson('/api/admin/settings/two-factor/reauthenticate', ['password' => 'password'])->assertOk();
        $started = $this->postJson('/api/admin/settings/two-factor/destination', ['method' => 'totp'])->assertOk();
        $code = app(AdminTotp::class)->currentCode($started->json('manualKey'), now()->getTimestamp());
        $this->postJson('/api/admin/settings/two-factor/destination/confirm', ['code' => $code])->assertOk();
        session()->forget(AdminTwoFactorSettingsPreparation::PENDING_KEY);
        session()->save();
        $this->postJson('/api/admin/settings/two-factor/destination/confirm', ['code' => $code])->assertForbidden();
    }

    /** 環境変数による救済中も通常管理者の設定変更用再認証は拒否する */
    public function test_environment_recovery_does_not_skip_normal_admin_reauth(): void
    {
        config(['shocotte.admin_two_factor.superuser_disabled' => true]);
        $this->activeActor(AdminSessionAuthCondition::Totp, false, true);
        $this->postJson('/api/admin/settings/two-factor/reauthenticate', ['password' => 'password'])
            ->assertForbidden();
    }

    /**
     * @param AdminSessionAuthCondition $condition 適用した条件
     * @param boolean                   $superuser 初期管理者か
     * @param boolean                   $stale     確認時刻を期限外にするか
     */
    private function activeActor(AdminSessionAuthCondition $condition, bool $superuser, bool $stale): User
    {
        Setting::query()->updateOrCreate(['key' => AdminTwoFactorSettingKey::Enabled->value], ['value' => '1', 'public_visible' => false]);
        Setting::query()->updateOrCreate(['key' => AdminTwoFactorSettingKey::Method->value], ['value' => $condition === AdminSessionAuthCondition::Email ? 'email' : 'totp', 'public_visible' => false]);
        $actor = User::factory()->superuser()->create([
            'is_superuser' => $superuser,
            'admin_session_key' => 'review-key',
            'admin_session_auth_context' => $condition->value,
        ]);
        $actor->refresh();
        $proof = new AdminSessionAuthProof($actor->id, $actor->admin_auth_version, 0, $condition, $stale ? now()->subMinutes(6) : now());
        $this->actingAs($actor)->withSession(['admin.session_key' => 'review-key', AdminSessionAuthProof::SESSION_KEY => $proof->toSession()]);

        return $actor;
    }

    /** テストで送られたコードを取得する */
    private function emailCode(): string
    {
        $code = '';
        Notification::assertSentTo(User::query()->firstOrFail(), AdminLoginEmailCodeNotification::class, function (AdminLoginEmailCodeNotification $notification) use (&$code): bool {
            $code = $notification->code;

            return true;
        });

        return $code;
    }
}
