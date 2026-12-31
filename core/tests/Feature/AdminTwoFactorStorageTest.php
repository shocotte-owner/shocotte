<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Domain\Authorization\Enums\AdminAuthChallengeType;
use App\Domain\Authorization\Enums\AdminTwoFactorSettingKey;
use App\Domain\Authorization\Services\AdminAuthCodeMac;
use App\Domain\Authorization\Services\PruneExpiredAdminAuthChallenges;
use App\Domain\Setting\Exceptions\InvalidSettings;
use App\Domain\Setting\Services\AdminTwoFactorSettingsVersionService;
use App\Domain\Setting\Services\SettingInputNormalizer;
use App\Models\AdminAuthChallenge;
use App\Models\AdminTwoFactorCredential;
use App\Models\User;
use App\Support\SiteSettings;
use Illuminate\Console\Scheduling\Schedule;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Tests\TestCase;

/**
 * 管理二段階認証の保存先、設定版、期限切れ削除
 */
final class AdminTwoFactorStorageTest extends TestCase
{
    use RefreshDatabase;

    /** 認証世代と認証条件は fillable でも Wire でも受け付けない */
    public function test_user_auth_columns_are_not_mass_assignable_or_wire_input(): void
    {
        self::assertTrue(Schema::hasColumns('users', [
            'admin_auth_version',
            'admin_session_auth_context',
        ]));

        $user = User::factory()->create();
        $user->fill([
            'admin_auth_version' => 4,
            'admin_session_auth_context' => 'forged',
        ])->save();
        $user->refresh();

        self::assertSame(0, $user->admin_auth_version);
        self::assertNull($user->admin_session_auth_context);
        self::assertNotContains('admin_auth_version', User::apiWireInputKeys());
        self::assertNotContains('admin_session_auth_context', User::apiWireInputKeys());
    }

    /** TOTP 秘密鍵の平文は DB に残らない */
    public function test_totp_secret_is_encrypted_at_rest(): void
    {
        $user = User::factory()->create();
        $plain = 'JBSWY3DPEHPK3PXP';

        $credential = AdminTwoFactorCredential::query()->create([
            'user_id' => $user->id,
            'secret' => $plain,
        ]);

        $stored = DB::table('admin_two_factor_credentials')->where('id', $credential->id)->value('secret');

        self::assertIsString($stored);
        self::assertStringNotContainsString($plain, $stored);
        self::assertSame($plain, $credential->refresh()->secret);
    }

    /** 登録準備の秘密鍵も平文のまま残さない */
    public function test_pending_enrollment_secret_is_encrypted_at_rest(): void
    {
        $user = User::factory()->create();
        $plain = 'PENDINGSECRETVALUE';

        $challenge = AdminAuthChallenge::query()->create([
            'user_id' => $user->id,
            'type' => AdminAuthChallengeType::TotpEnrollment,
            'pending_secret' => $plain,
            'expires_at' => now()->addMinutes(10),
        ]);

        $stored = DB::table('admin_auth_challenges')->where('id', $challenge->id)->value('pending_secret');

        self::assertIsString($stored);
        self::assertStringNotContainsString($plain, $stored);
        self::assertSame($plain, $challenge->refresh()->pending_secret);
    }

    /** 二段階認証の 2 キーは非公開で登録し、設定版は汎用更新から外す */
    public function test_settings_version_is_internal_and_monotonic(): void
    {
        $definitions = SiteSettings::definitions();
        foreach (AdminTwoFactorSettingKey::values() as $key) {
            self::assertArrayHasKey($key, $definitions);
            self::assertFalse($definitions[$key]['public_visible']);
        }
        self::assertArrayNotHasKey(
            AdminTwoFactorSettingsVersionService::KEY,
            $definitions,
        );

        $version = app(AdminTwoFactorSettingsVersionService::class);
        self::assertSame(0, $version->current());
        self::assertSame(1, $version->increment());
        self::assertSame(2, $version->increment());

        $this->assertDatabaseHas('settings', [
            'key' => AdminTwoFactorSettingsVersionService::KEY,
            'value' => '2',
            'public_visible' => false,
        ]);

        $normalized = app(SettingInputNormalizer::class)->normalize([
            'adminTwoFactorEnabled' => '1',
            'adminTwoFactorMethod' => 'email',
        ]);
        self::assertSame('1', $normalized['admin_two_factor_enabled']);
        self::assertSame('email', $normalized['admin_two_factor_method']);

        try {
            app(SettingInputNormalizer::class)->normalize([
                'adminTwoFactorSettingsVersion' => '9',
            ]);
            self::fail('the settings version key must stay out of the generic update');
        } catch (InvalidSettings $exception) {
            self::assertArrayHasKey('adminTwoFactorSettingsVersion', $exception->errors);
        }
    }

    /** 期限切れと、HMAC 鍵が変わった要求だけを削除する */
    public function test_prune_removes_expired_and_rotated_hmac_challenges_only(): void
    {
        $user = User::factory()->create();
        $mac = app(AdminAuthCodeMac::class);

        AdminAuthChallenge::query()->create([
            'user_id' => $user->id,
            'type' => AdminAuthChallengeType::Login,
            'expires_at' => now()->subMinute(),
        ]);
        $live = AdminAuthChallenge::query()->create([
            'user_id' => $user->id,
            'type' => AdminAuthChallengeType::Login,
            'expires_at' => now()->addMinutes(5),
        ]);
        AdminAuthChallenge::query()->create([
            'user_id' => $user->id,
            'type' => AdminAuthChallengeType::EnrollmentEmail,
            'expires_at' => now()->addMinutes(5),
            'code_hmac' => $mac->sign('rotated', '012345'),
            'hmac_key_id' => 'outdated-key-id',
        ]);

        $deleted = app(PruneExpiredAdminAuthChallenges::class)->prune();

        self::assertSame(2, $deleted);
        self::assertSame(1, AdminAuthChallenge::query()->count());
        self::assertTrue($live->refresh()->exists);
    }

    /** 定期実行に削除コマンドが載っている */
    public function test_prune_command_is_scheduled_hourly(): void
    {
        $scheduled = false;
        foreach (app(Schedule::class)->events() as $event) {
            if (str_contains((string) $event->command, 'shocotte:admin-two-factor-prune')) {
                $scheduled = true;
            }
        }

        self::assertTrue($scheduled);

        $user = User::factory()->create();
        AdminAuthChallenge::query()->create([
            'user_id' => $user->id,
            'type' => AdminAuthChallengeType::Login,
            'expires_at' => now()->subMinute(),
        ]);

        self::assertSame(0, Artisan::call('shocotte:admin-two-factor-prune'));
        self::assertSame(0, AdminAuthChallenge::query()->count());
    }
}
