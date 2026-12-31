<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Domain\Authorization\Dto\AdminLoginChallengeState;
use App\Domain\Authorization\Enums\AdminAuthChallengeType;
use App\Domain\Authorization\Enums\AdminTwoFactorSettingKey;
use App\Domain\Setting\Exceptions\InvalidSettings;
use App\Domain\Setting\Services\AdminTwoFactorSettingsEmailDestination;
use App\Domain\Setting\Services\AdminTwoFactorSettingsPreparation;
use App\Domain\Setting\Services\AdminTwoFactorSettingsProof;
use App\Domain\Setting\Services\AdminTwoFactorSettingsVersionService;
use App\Domain\Setting\Services\SettingWriteService;
use App\Models\ActivityLog;
use App\Models\AdminAuthChallenge;
use App\Models\AdminTwoFactorCredential;
use App\Models\AdminTwoFactorRecoveryCode;
use App\Models\Setting;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

/**
 * 管理二段階認証のサイト設定
 */
final class AdminTwoFactorSettingsTest extends TestCase
{
    use RefreshDatabase;

    /** 同じ Cookie セッションで確認要求を引き継ぐ */
    protected function setUp(): void
    {
        parent::setUp();
        session()->start();
        $this->withCredentials()->withCookie(session()->getName(), session()->getId());
    }

    /** 公開設定には出さず、管理一覧には非公開で載る */
    public function test_keys_stay_out_of_public_settings(): void
    {
        Sanctum::actingAs(User::factory()->admin()->create());

        $public = $this->getJson('/api/settings')->assertOk()->json();
        self::assertIsArray($public);
        self::assertArrayNotHasKey('adminTwoFactorEnabled', $public);
        self::assertArrayNotHasKey('adminTwoFactorMethod', $public);

        $admin = $this->getJson('/api/admin/settings')->assertOk()->json();
        self::assertIsArray($admin);
        $enabled = collect($admin)->firstWhere('key', 'adminTwoFactorEnabled');
        $method = collect($admin)->firstWhere('key', 'adminTwoFactorMethod');
        self::assertIsArray($enabled);
        self::assertIsArray($method);
        self::assertSame('0', $enabled['value']);
        self::assertSame('totp', $method['value']);
        self::assertFalse($enabled['publicVisible']);
        self::assertFalse($method['publicVisible']);
    }

    /** サイト名だけの保存は追加認証を求めない */
    public function test_site_name_save_does_not_require_reauth(): void
    {
        Sanctum::actingAs(User::factory()->admin()->create());

        $this->putJson('/api/admin/settings', [
            'settings' => ['siteName' => 'Renamed'],
        ])->assertOk();

        self::assertSame('Renamed', Setting::query()->where('key', 'site_name')->value('value'));
        self::assertSame(0, app(AdminTwoFactorSettingsVersionService::class)->current());
    }

    /** 値が変わらない認証キーは再認証の対象にしない */
    public function test_unchanged_auth_keys_do_not_require_reauth(): void
    {
        Sanctum::actingAs(User::factory()->admin()->create());

        $this->putJson('/api/admin/settings', [
            'settings' => [
                'adminTwoFactorEnabled' => '0',
                'adminTwoFactorMethod' => 'totp',
            ],
        ])->assertOk();

        self::assertSame(0, app(AdminTwoFactorSettingsVersionService::class)->current());
    }

    /** 証明がない有効化は拒否する */
    public function test_enabling_without_proof_is_rejected(): void
    {
        Sanctum::actingAs(User::factory()->superuser()->create());

        $this->putJson('/api/admin/settings', [
            'settings' => ['adminTwoFactorEnabled' => '1'],
        ])->assertStatus(422)
            ->assertJsonValidationErrors(['settings.adminTwoFactorEnabled']);

        self::assertNotSame('1', Setting::query()->where('key', AdminTwoFactorSettingKey::Enabled->value)->value('value'));
    }

    /** 再認証だけでは、有効化に必要な変更先確認を代替しない */
    public function test_enabling_without_destination_proof_is_rejected(): void
    {
        $admin = User::factory()->superuser()->create();
        Sanctum::actingAs($admin);

        $this->withSession($this->proofs($admin, 0, null))
            ->putJson('/api/admin/settings', [
                'settings' => [
                    'adminTwoFactorEnabled' => '1',
                    'adminTwoFactorMethod' => 'totp',
                ],
            ])->assertStatus(422)
            ->assertJsonValidationErrors(['settings.adminTwoFactorMethod']);

        self::assertNotSame(
            '1',
            Setting::query()->where('key', AdminTwoFactorSettingKey::Enabled->value)->value('value'),
        );
    }

    /** 不正な方式は保存しない */
    public function test_unknown_method_is_rejected(): void
    {
        Sanctum::actingAs(User::factory()->admin()->create());

        $this->putJson('/api/admin/settings', [
            'settings' => ['adminTwoFactorMethod' => 'sms'],
        ])->assertStatus(422)
            ->assertJsonValidationErrors(['settings.adminTwoFactorMethod']);
    }

    /** 汎用保存からも認証設定を変えられない */
    public function test_generic_save_rejects_two_factor_changes(): void
    {
        $this->expectException(InvalidSettings::class);

        app(SettingWriteService::class)->saveValues([
            AdminTwoFactorSettingKey::Enabled->value => '1',
        ]);
    }

    /** 証明があれば有効化し、操作者以外のセッションと未完了要求を切る */
    public function test_enabling_rotates_other_sessions_and_keeps_secrets(): void
    {
        $admin = User::factory()->superuser()->create([
            'admin_session_key' => 'operator-before',
        ]);
        $secret = 'kept-secret';
        AdminTwoFactorCredential::query()->create([
            'user_id' => $admin->id,
            'secret' => $secret,
            'confirmed_at' => now(),
        ]);
        AdminTwoFactorRecoveryCode::query()->create([
            'user_id' => $admin->id,
            'code_hash' => hash('sha256', 'recovery'),
        ]);
        $challenge = AdminAuthChallenge::query()->create([
            'user_id' => $admin->id,
            'type' => AdminAuthChallengeType::Login,
            'session_id' => 'other-browser',
            'expires_at' => now()->addMinutes(10),
        ]);
        Sanctum::actingAs($admin);

        $this->withSession($this->proofs($admin, 0, 'totp'))
            ->putJson('/api/admin/settings', [
                'settings' => [
                    'adminTwoFactorEnabled' => '1',
                    'adminTwoFactorMethod' => 'totp',
                ],
            ])->assertOk();

        $admin->refresh();
        self::assertSame('1', Setting::query()->where('key', AdminTwoFactorSettingKey::Enabled->value)->value('value'));
        self::assertSame(1, app(AdminTwoFactorSettingsVersionService::class)->current());
        self::assertSame($secret, AdminTwoFactorCredential::query()->where('user_id', $admin->id)->firstOrFail()->secret);
        self::assertSame(1, AdminTwoFactorRecoveryCode::query()->where('user_id', $admin->id)->count());
        self::assertNotNull($challenge->fresh()?->consumed_at);
        self::assertNotSame('operator-before', $admin->admin_session_key);
        self::assertSame($admin->admin_session_key, session('admin.session_key'));
        self::assertSame('totp', $admin->admin_session_auth_context);
        self::assertNull(session(AdminTwoFactorSettingsProof::DESTINATION_KEY));

        $log = ActivityLog::query()->where('action', 'admin.two_factor.settings_changed')->first();
        self::assertNotNull($log);
        self::assertSame(['enabled' => '1', 'method' => 'totp', 'ip' => '127.0.0.1'], $log->context);

        $this->flushSession();
        $this->withSession([AdminLoginChallengeState::SESSION_KEY => $challenge->id])
            ->postJson('/api/admin/login/challenge/verify', ['code' => '123456'])
            ->assertUnauthorized();
        self::assertSame(0, ActivityLog::query()->where('action', 'admin.login')->count());

        $this->app['auth']->forgetGuards();
        $this->flushSession();
        $reloaded = User::query()->findOrFail($admin->id);
        $this->actingAs($reloaded)->withSession(['admin.session_key' => 'operator-before']);
        session()->save();
        $this->getJson('/api/admin/settings')->assertUnauthorized();
    }

    /** OFF にしても秘密鍵とリカバリーコードは消えない */
    public function test_turning_off_keeps_credentials(): void
    {
        Setting::query()->updateOrCreate(
            ['key' => AdminTwoFactorSettingKey::Enabled->value],
            ['value' => '1', 'public_visible' => false],
        );
        $admin = User::factory()->superuser()->create();
        AdminTwoFactorCredential::query()->create([
            'user_id' => $admin->id,
            'secret' => 'still-here',
            'confirmed_at' => now(),
        ]);
        AdminTwoFactorRecoveryCode::query()->create([
            'user_id' => $admin->id,
            'code_hash' => hash('sha256', 'keep'),
        ]);
        Sanctum::actingAs($admin);

        $this->withSession($this->proofs($admin, 0, null))
            ->putJson('/api/admin/settings', [
                'settings' => ['adminTwoFactorEnabled' => '0'],
            ])->assertOk();

        self::assertSame('0', Setting::query()->where('key', AdminTwoFactorSettingKey::Enabled->value)->value('value'));
        self::assertSame('still-here', AdminTwoFactorCredential::query()->where('user_id', $admin->id)->firstOrFail()->secret);
        self::assertSame(1, AdminTwoFactorRecoveryCode::query()->where('user_id', $admin->id)->count());
        self::assertSame(1, app(AdminTwoFactorSettingsVersionService::class)->current());
    }

    /**
     * 再認証のセッション
     *
     * @param  User        $user    操作者
     * @param  integer     $version 保存前の設定版
     * @param  string|null $method  変更先の方式。不要なら null
     * @return array<string, mixed>
     */
    private function proofs(User $user, int $version, ?string $method): array
    {
        $now = now()->toAtomString();
        $session = [
            AdminTwoFactorSettingsProof::REAUTH_KEY => [
                'user_id' => $user->id,
                'auth_version' => (int) $user->admin_auth_version,
                'settings_version' => $version,
                'password_confirmed_at' => $now,
                'additional_confirmed_at' => $now,
            ],
        ];
        if ($method === null) {
            return $session;
        }

        session()->start();
        $challenge = AdminAuthChallenge::query()->create([
            'user_id' => $user->id,
            'type' => AdminAuthChallengeType::SettingsDestination,
            'session_id' => session()->getId(),
            'admin_auth_version' => (int) $user->admin_auth_version,
            'settings_version' => $version,
            'credentials_fingerprint' => hash('sha256', (string) $user->getAuthPassword()),
            'destination_hash' => hash('sha256', mb_strtolower(trim($user->email))),
            'verified_at' => now(),
            'expires_at' => now()->addMinutes(5),
        ]);
        $session[AdminTwoFactorSettingsEmailDestination::CHALLENGE_KEY] = $challenge->id;
        $session[AdminTwoFactorSettingsPreparation::METHOD_KEY] = $method;
        $session[AdminTwoFactorSettingsPreparation::PENDING_KEY] = [
            'challengeId' => $challenge->id, 'method' => $method, 'hashes' => [],
            'step' => null, 'confirmedAt' => $now, 'acknowledged' => true,
        ];
        $session[AdminTwoFactorSettingsProof::DESTINATION_KEY] = [
            'challengeId' => $challenge->id,
            'user_id' => $user->id,
            'auth_version' => (int) $user->admin_auth_version,
            'settings_version' => $version,
            'method' => $method,
            'confirmed_at' => $now,
        ];

        return $session;
    }
}
