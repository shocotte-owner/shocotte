<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Domain\Authorization\Dto\AdminSessionAuthProof;
use App\Domain\Authorization\Enums\AdminSessionAuthCondition;
use App\Domain\Authorization\Enums\AdminTwoFactorSettingKey;
use App\Domain\Setting\Actions\ConfirmAdminTwoFactorSettingsAction;
use App\Domain\Setting\Services\AdminTwoFactorSettingsProof;
use App\Domain\Setting\Services\AdminTwoFactorSettingsVersionService;
use App\Models\ActivityLog;
use App\Models\AdminAuthChallenge;
use App\Models\AdminTwoFactorCredential;
use App\Models\AdminTwoFactorRecoveryCode;
use App\Models\Setting;
use App\Models\User;
use Illuminate\Auth\Access\AuthorizationException;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Notification;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\TestCase;

/** 通常の管理者による認証設定変更と確認操作を拒否する */
final class AdminTwoFactorSettingsAuthorizationTest extends TestCase
{
    use RefreshDatabase;

    /**
     * @return iterable<string, array{string, string}>
     */
    public static function changes(): iterable
    {
        yield '有効化' => ['adminTwoFactorEnabled', '1'];
        yield '無効時の方式変更' => ['adminTwoFactorMethod', 'email'];
    }

    /**
     * 正しい本人確認証明があっても権限を代替せず、混在したサイト名も保存しない
     *
     * @param string $key   変更キー
     * @param string $value 変更値
     */
    #[DataProvider('changes')]
    public function test_admin_cannot_change_auth_settings_even_with_fresh_proof(string $key, string $value): void
    {
        $this->normalAdmin();
        $this->putJson('/api/admin/settings', ['settings' => [$key => $value, 'siteName' => 'Forbidden change']])
            ->assertForbidden();

        $this->assertDatabaseMissing('settings', ['key' => 'site_name', 'value' => 'Forbidden change']);
        $this->assertDatabaseMissing('settings', ['key' => AdminTwoFactorSettingKey::Enabled->value, 'value' => '1']);
        $this->assertDatabaseMissing('settings', ['key' => AdminTwoFactorSettingKey::Method->value, 'value' => 'email']);
        self::assertSame(0, app(AdminTwoFactorSettingsVersionService::class)->current());
        self::assertSame(0, ActivityLog::query()->count());
    }

    /**
     * @return iterable<string, array{string, array<string, string>}>
     */
    public static function operations(): iterable
    {
        yield '再認証' => ['reauthenticate', ['password' => 'password']];
        yield 'メール開始' => ['destination', ['method' => 'email']];
        yield 'TOTP 開始' => ['destination', ['method' => 'totp']];
        yield 'コード確認' => ['destination/confirm', ['code' => '123456']];
        yield 'コード保存確認' => ['destination/acknowledge', []];
    }

    /**
     * 確認 API への直接要求はメール送信・認証情報生成より先に拒否する
     *
     * @param string                $operation 操作
     * @param array<string, string> $payload   入力
     */
    #[DataProvider('operations')]
    public function test_confirmation_endpoints_reject_normal_admin(string $operation, array $payload): void
    {
        Notification::fake();
        $this->normalAdmin();
        $this->postJson('/api/admin/settings/two-factor/'.$operation, $payload)->assertForbidden();

        Notification::assertNothingSent();
        self::assertSame(0, AdminAuthChallenge::query()->count());
        self::assertSame(0, AdminTwoFactorCredential::query()->count());
        self::assertSame(0, AdminTwoFactorRecoveryCode::query()->count());
        self::assertSame(0, ActivityLog::query()->count());
    }

    /** HTTP の middleware を経由しなくても Action が権限を検証する */
    public function test_action_rejects_normal_admin_before_password_verification(): void
    {
        $actor = $this->normalAdmin();
        $this->expectException(AuthorizationException::class);

        app(ConfirmAdminTwoFactorSettingsAction::class)->reauthenticate($actor, 'password', null, '127.0.0.1');
    }

    /** 通常の設定と既定値が同じ認証設定を一緒に保存できる */
    public function test_admin_can_save_regular_settings_with_unchanged_auth_keys(): void
    {
        $this->normalAdmin();
        $this->putJson('/api/admin/settings', ['settings' => [
            'siteName' => 'Allowed change', 'adminTwoFactorEnabled' => '0', 'adminTwoFactorMethod' => 'totp',
        ]])->assertOk();

        $this->assertDatabaseHas('settings', ['key' => 'site_name', 'value' => 'Allowed change']);
        self::assertSame(0, app(AdminTwoFactorSettingsVersionService::class)->current());
    }

    /** 無効化と有効中の方式変更でも全体設定を保存しない */
    public function test_admin_cannot_disable_or_change_an_active_method(): void
    {
        $actor = $this->normalAdmin();
        Setting::query()->updateOrCreate(['key' => AdminTwoFactorSettingKey::Enabled->value], ['value' => '1']);
        $actor->forceFill(['admin_session_key' => 'authorized-session', 'admin_session_auth_context' => 'totp'])->save();
        $proof = new AdminSessionAuthProof($actor->id, $actor->admin_auth_version, 0, AdminSessionAuthCondition::Totp, now());
        $this->withSession(['admin.session_key' => 'authorized-session', AdminSessionAuthProof::SESSION_KEY => $proof->toSession()]);
        foreach ([['adminTwoFactorEnabled' => '0'], ['adminTwoFactorMethod' => 'email']] as $settings) {
            $this->putJson('/api/admin/settings', ['settings' => $settings])->assertForbidden();
        }
        $this->assertDatabaseHas('settings', ['key' => AdminTwoFactorSettingKey::Enabled->value, 'value' => '1']);
        $this->assertDatabaseMissing('settings', ['key' => AdminTwoFactorSettingKey::Method->value, 'value' => 'email']);
        self::assertSame(0, app(AdminTwoFactorSettingsVersionService::class)->current());
    }

    /** 正しいパスワードと直近の証明を持つ通常管理者 */
    private function normalAdmin(): User
    {
        session()->start();
        $this->withCredentials()->withCookie(session()->getName(), session()->getId());
        $actor = User::factory()->admin()->create();
        $actor->refresh();
        $this->actingAs($actor)->withSession([AdminTwoFactorSettingsProof::REAUTH_KEY => [
            'user_id' => $actor->id, 'auth_version' => $actor->admin_auth_version, 'settings_version' => 0,
            'password_confirmed_at' => now()->toAtomString(), 'additional_confirmed_at' => now()->toAtomString(),
        ]]);

        return $actor;
    }
}
