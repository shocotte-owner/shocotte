<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Domain\Authorization\Dto\AdminSessionAuthProof;
use App\Domain\Authorization\Enums\AdminSessionAuthCondition;
use App\Domain\Authorization\Enums\AdminTwoFactorSettingKey;
use App\Domain\Setting\Services\AdminTwoFactorSettingsVersionService;
use App\Models\Setting;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

/**
 * 二段階認証 ON のとき、証明のない管理 Cookie を拒否する
 */
final class AdminSessionAuthProofTest extends TestCase
{
    use RefreshDatabase;

    /** OFF のときは従来どおりパスワードログインで /auth/me が本人を返す */
    public function test_disabled_two_factor_keeps_the_existing_login(): void
    {
        $admin = User::factory()->admin()->create(['password' => 'password123']);

        $this->postJson('/api/admin/login', [
            'email' => $admin->email,
            'password' => 'password123',
        ])->assertOk();

        $this->getJson('/api/auth/me')
            ->assertOk()
            ->assertJsonPath('user.email', $admin->email);
    }

    /** 二段階認証が有効なとき、完了証明のないセッションは利用できない */
    public function test_enabled_two_factor_rejects_a_session_without_proof(): void
    {
        $this->enableTwoFactor();
        $admin = User::factory()->admin()->create(['password' => 'password123']);

        $this->postJson('/api/admin/login', [
            'email' => $admin->email,
            'password' => 'password123',
        ])->assertOk();

        $this->getJson('/api/auth/me')
            ->assertOk()
            ->assertJsonPath('user', null)
            ->assertJsonPath('abilities', []);

        $this->getJson('/api/admin/dashboard')->assertUnauthorized();
        $this->getJson('/api/oauth/authorization')->assertUnauthorized();
    }

    /** 有効キー未発行の互換では、証明を付けても追加認証を通過できない */
    public function test_legacy_missing_session_key_does_not_bypass_two_factor(): void
    {
        $this->enableTwoFactor();
        $admin = User::factory()->admin()->create();
        $admin->forceFill([
            'admin_session_key' => null,
            'admin_session_auth_context' => AdminSessionAuthCondition::Totp->value,
        ])->save();
        $admin->refresh();

        $this->actingAs($admin)
            ->withSession($this->proofSession($admin, AdminSessionAuthCondition::Totp, sessionKey: 'legacy'))
            ->getJson('/api/auth/me')
            ->assertOk()
            ->assertJsonPath('user', null);
    }

    /** 世代・設定版・条件・ユーザーが一致する証明だけ通す */
    public function test_matching_proof_is_accepted_and_stale_proofs_are_rejected(): void
    {
        $this->enableTwoFactor();
        $admin = $this->issuedUser(AdminSessionAuthCondition::Totp);
        $other = User::factory()->admin()->create();

        $this->actingAs($admin->fresh())
            ->withSession($this->proofSession($admin, AdminSessionAuthCondition::Totp))
            ->getJson('/api/auth/me')
            ->assertOk()
            ->assertJsonPath('user.email', $admin->email);

        $admin->forceFill(['admin_session_auth_context' => null])->save();
        $this->actingAs($admin->fresh())
            ->withSession($this->proofSession($admin, AdminSessionAuthCondition::Totp))
            ->getJson('/api/auth/me')
            ->assertJsonPath('user', null);

        $admin->forceFill([
            'admin_session_auth_context' => AdminSessionAuthCondition::Totp->value,
            'admin_auth_version' => 1,
        ])->save();
        $this->actingAs($admin->fresh())
            ->withSession($this->proofSession($admin, AdminSessionAuthCondition::Totp, authVersion: 0))
            ->getJson('/api/auth/me')
            ->assertJsonPath('user', null);

        app(AdminTwoFactorSettingsVersionService::class)->increment();
        $admin = $this->issuedUser(AdminSessionAuthCondition::Totp);
        $this->actingAs($admin->fresh())
            ->withSession($this->proofSession($admin, AdminSessionAuthCondition::Totp, settingsVersion: 0))
            ->getJson('/api/auth/me')
            ->assertJsonPath('user', null);

        $stolen = new AdminSessionAuthProof(
            $other->id,
            0,
            0,
            AdminSessionAuthCondition::Totp,
            Carbon::parse('2026-10-23T12:00:00+09:00'),
        );
        $this->actingAs($admin->fresh())
            ->withSession([
                'admin.session_key' => $admin->admin_session_key,
                AdminSessionAuthProof::SESSION_KEY => $stolen->toSession(),
            ])
            ->getJson('/api/auth/me')
            ->assertJsonPath('user', null);
    }

    /** 環境変数の省略はスーパーユーザ本人の証明条件だけで、他の管理者には効かない */
    public function test_environment_bypass_applies_only_to_the_superuser_proof(): void
    {
        $this->enableTwoFactor();
        config(['shocotte.admin_two_factor.superuser_disabled' => true]);

        $admin = $this->issuedUser(AdminSessionAuthCondition::SuperuserEnvironment);
        $this->actingAs($admin->fresh())
            ->withSession($this->proofSession($admin, AdminSessionAuthCondition::SuperuserEnvironment))
            ->getJson('/api/auth/me')
            ->assertJsonPath('user', null);

        $superuser = $this->issuedUser(AdminSessionAuthCondition::SuperuserEnvironment, superuser: true);
        $this->actingAs($superuser->fresh())
            ->withSession($this->proofSession($superuser, AdminSessionAuthCondition::SuperuserEnvironment))
            ->getJson('/api/auth/me')
            ->assertOk()
            ->assertJsonPath('user.email', $superuser->email);

        $this->actingAs($superuser->fresh())
            ->withSession($this->proofSession($superuser, AdminSessionAuthCondition::Totp))
            ->getJson('/api/auth/me')
            ->assertJsonPath('user', null);

        config(['shocotte.admin_two_factor.superuser_disabled' => false]);
        $this->actingAs($superuser->fresh())
            ->withSession($this->proofSession($superuser, AdminSessionAuthCondition::SuperuserEnvironment))
            ->getJson('/api/auth/me')
            ->assertJsonPath('user', null);
    }

    /** 方式がメールのとき、TOTP の証明は無効になる */
    public function test_email_method_rejects_a_totp_proof(): void
    {
        $this->enableTwoFactor('email');
        $admin = $this->issuedUser(AdminSessionAuthCondition::Totp);

        $this->actingAs($admin->fresh())
            ->withSession($this->proofSession($admin, AdminSessionAuthCondition::Totp))
            ->getJson('/api/auth/me')
            ->assertJsonPath('user', null);

        $admin = $this->issuedUser(AdminSessionAuthCondition::Email);
        $this->actingAs($admin->fresh())
            ->withSession($this->proofSession($admin, AdminSessionAuthCondition::Email))
            ->getJson('/api/auth/me')
            ->assertOk()
            ->assertJsonPath('user.email', $admin->email);
    }

    /** Bearer の個人アクセストークンにはブラウザー用の証明を要求しない */
    public function test_personal_access_token_skips_the_browser_proof(): void
    {
        $this->enableTwoFactor();
        $editor = User::factory()->editor()->create();
        $editor->forceFill([
            'admin_session_key' => 'session-key-from-prior-login',
        ])->save();
        $plain = $editor->createToken('legacy-pat')->plainTextToken;

        Sanctum::actingAs($editor);
        $this->withToken($plain)
            ->getJson('/api/admin/articles')
            ->assertOk();
    }

    /** 1 以外の値は ON にしない */
    public function test_non_one_setting_value_stays_off(): void
    {
        Setting::query()->create([
            'key' => AdminTwoFactorSettingKey::Enabled->value,
            'value' => 'true',
            'public_visible' => false,
        ]);
        $admin = User::factory()->admin()->create(['password' => 'password123']);

        $this->postJson('/api/admin/login', [
            'email' => $admin->email,
            'password' => 'password123',
        ])->assertOk();

        $this->getJson('/api/auth/me')
            ->assertOk()
            ->assertJsonPath('user.email', $admin->email);
    }

    /**
     * 二段階認証を ON にする。方式を渡したときだけ method 行も書く
     *
     * @param  string|null $method 認証方式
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

    /**
     * 有効キーと証明条件を発行済みにしたユーザー
     *
     * @param  AdminSessionAuthCondition $condition セッションに紐づく条件
     * @param  boolean                   $superuser 初期スーパーユーザにするか
     */
    private function issuedUser(AdminSessionAuthCondition $condition, bool $superuser = false): User
    {
        $factory = User::factory();
        $user = ($superuser ? $factory->superuser() : $factory->admin())->create();
        $user->forceFill([
            'admin_session_key' => 'issued-session-key',
            'admin_session_auth_context' => $condition->value,
            'admin_auth_version' => 0,
        ])->save();

        return $user->fresh() ?? $user;
    }

    /**
     * 完了証明を載せたセッション
     *
     * @param  User                      $user            対象
     * @param  AdminSessionAuthCondition $condition       証明の条件
     * @param  integer                   $settingsVersion 設定版
     * @param  integer|null              $authVersion     ユーザー認証世代。未指定は現在値
     * @param  string|null               $sessionKey      セッション上の有効キー。未指定は保存値
     * @return array<string, mixed>
     */
    private function proofSession(
        User $user,
        AdminSessionAuthCondition $condition,
        int $settingsVersion = 0,
        ?int $authVersion = null,
        ?string $sessionKey = null,
    ): array {
        $proof = new AdminSessionAuthProof(
            $user->id,
            $authVersion ?? $user->admin_auth_version,
            $settingsVersion,
            $condition,
            Carbon::parse('2026-10-23T12:00:00+09:00'),
        );

        return [
            'admin.session_key' => $sessionKey ?? $user->admin_session_key,
            AdminSessionAuthProof::SESSION_KEY => $proof->toSession(),
        ];
    }
}
