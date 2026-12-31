<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Domain\Authorization\Enums\AdminAuthChallengeType;
use App\Domain\Authorization\Services\AdminSecurityEnrollment;
use App\Domain\Authorization\Services\AdminTotp;
use App\Models\ActivityLog;
use App\Models\AdminAuthChallenge;
use App\Models\AdminTwoFactorCredential;
use App\Models\AdminTwoFactorRecoveryCode;
use App\Models\Setting;
use App\Models\User;
use Illuminate\Contracts\Notifications\Dispatcher;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Notification;
use Mockery\MockInterface;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\Support\InteractsWithAdminSecurity;
use Tests\Support\PublicSiteUrl;
use Tests\TestCase;

/** 本人用の試行制限・失効・通知失敗・CSRF の境界 */
final class AdminSecurityBoundaryTest extends TestCase
{
    use InteractsWithAdminSecurity;
    use RefreshDatabase;

    /** 同じ Cookie と固定した時刻で検証する */
    protected function setUp(): void
    {
        parent::setUp();
        $this->travelTo(now()->startOfSecond());
        session()->start();
        $this->withCredentials()->withCookie(session()->getName(), session()->getId());
        Notification::fake();
    }

    /** 新しい確認を始めても累積失敗の上限は回避できない */
    public function test_challenge_and_user_failure_limits_survive_restart(): void
    {
        $actor = $this->actor('totp');
        $this->reauthenticate($actor);
        for ($round = 0; $round < 2; $round++) {
            $secret = $this->postJson('/api/admin/security/enrollment/start')->assertOk()->json('manualKey');
            $wrong = $this->wrongTotpCode($secret);
            for ($attempt = 0; $attempt < 5; $attempt++) {
                $this->postJson('/api/admin/security/enrollment/confirm', ['code' => $wrong])->assertUnprocessable();
            }
        }
        $this->postJson('/api/admin/security/enrollment/start')->assertStatus(429);
        self::assertSame(1, AdminTwoFactorCredential::query()->count());
        self::assertSame(1, AdminTwoFactorRecoveryCode::query()->count());
    }

    /** 期限切れ・旧コード・別用途のメールは本人確認に利用できない */
    public function test_email_code_ttl_and_resend_replace_previous_code(): void
    {
        $actor = $this->actor('email');
        $this->reauthenticate($actor);
        $this->postJson('/api/admin/security/email/send')->assertOk();
        $old = $this->emailCode($actor);
        $challenge = AdminAuthChallenge::query()->where('type', AdminAuthChallengeType::SecurityEmail)->firstOrFail();
        $challenge->forceFill(['last_sent_at' => now()->subSeconds(301)])->save();
        $this->postJson('/api/admin/security/email/confirm', ['code' => $old])->assertUnprocessable();
        $this->postJson('/api/admin/security/email/send')->assertOk();
        $current = $this->emailCode($actor);
        if ($current !== $old) {
            $this->postJson('/api/admin/security/email/confirm', ['code' => $old])->assertUnprocessable();
        }
        $this->postJson('/api/admin/security/email/confirm', ['code' => $current])->assertOk();
    }

    /** パスワードだけの再確認で古い追加認証を延長しない */
    public function test_password_only_never_renews_an_expired_factor(): void
    {
        $actor = $this->actor('totp');
        $this->reauthenticate($actor);
        $this->travel(5)->minutes();
        $this->postJson('/api/admin/security/reauthenticate', ['password' => 'password'])->assertOk()->assertJsonPath('status', 'codeRequired');
        $this->postJson('/api/admin/security/recovery-codes/regenerate')->assertForbidden();
        self::assertSame(1, AdminTwoFactorRecoveryCode::query()->count());
    }

    /**
     * @return iterable<string, array{string, string, int}>
     */
    public static function credentialChanges(): iterable
    {
        yield 'パスワード変更' => ['password', 'changed-password', 401];
        yield 'メール変更' => ['email', 'changed@example.test', 403];
        yield '設定版変更' => ['settings', '99', 401];
    }

    /**
     * 更新された資格条件では再認証済み要求も無効になる
     *
     * @param string  $field    変更対象
     * @param string  $value    変更値
     * @param integer $expected 拒否ステータス
     */
    #[DataProvider('credentialChanges')]
    public function test_credential_changes_invalidate_proof(string $field, string $value, int $expected): void
    {
        $actor = $this->actor('totp');
        $this->reauthenticate($actor);
        match ($field) {
            'settings' => Setting::query()->updateOrCreate(['key' => 'admin_two_factor_settings_version'], ['value' => $value]),
            default => $actor->forceFill([$field => $value])->save(),
        };
        $this->postJson('/api/admin/security/recovery-codes/regenerate')->assertStatus($expected);
        self::assertSame(1, AdminTwoFactorRecoveryCode::query()->count());
    }

    /** セッション内の材料を失っても確認済み要求からコードを再表示しない */
    public function test_lost_pending_material_does_not_allow_reissue_or_commit(): void
    {
        $actor = $this->actor('totp');
        $this->reauthenticate($actor);
        $secret = $this->postJson('/api/admin/security/enrollment/start')->assertOk()->json('manualKey');
        $code = app(AdminTotp::class)->currentCode($secret, now()->getTimestamp());
        $this->postJson('/api/admin/security/enrollment/confirm', ['code' => $code])->assertOk();
        session()->forget(AdminSecurityEnrollment::PENDING_KEY);
        session()->save();
        $this->postJson('/api/admin/security/enrollment/confirm', ['code' => $code])->assertForbidden();
        $this->postJson('/api/admin/security/enrollment/acknowledge')->assertForbidden();
        self::assertSame(1, AdminTwoFactorRecoveryCode::query()->count());
    }

    /** 再発行は本人以外のコードに影響せず、旧 remember・認証世代・要求を失効する */
    public function test_regeneration_invalidates_only_the_actors_old_authentication(): void
    {
        $actor = $this->actor('totp');
        $other = User::factory()->editor()->create();
        $otherCode = AdminTwoFactorRecoveryCode::query()->create(['user_id' => $other->id, 'code_hash' => hash('sha256', 'other-code')]);
        $version = $actor->admin_auth_version;
        $remember = $actor->remember_token;
        $this->reauthenticate($actor);
        $this->postJson('/api/admin/security/recovery-codes/regenerate')->assertOk();
        $actor->refresh();
        self::assertSame($version + 1, $actor->admin_auth_version);
        self::assertNotSame($remember, $actor->remember_token);
        self::assertNotSame('security-test-key', $actor->admin_session_key);
        self::assertTrue(AdminTwoFactorRecoveryCode::query()->whereKey($otherCode->id)->exists());
        self::assertSame(0, AdminAuthChallenge::query()->where('user_id', $actor->id)->whereNull('consumed_at')->count());
        $this->actingAs($actor);
        $this->getJson('/api/admin/security')->assertOk();
        $this->withSession(['admin.session_key' => 'security-test-key']);
        session()->save();
        $this->getJson('/api/admin/security')->assertUnauthorized();
    }

    /** 通知失敗を記録しても新コードの確定と旧コード失効は取り消さない */
    public function test_notification_failure_does_not_restore_old_codes(): void
    {
        $actor = $this->actor('totp');
        $this->reauthenticate($actor);
        $this->mock(Dispatcher::class, function (MockInterface $mock): void {
            $mock->shouldReceive('send')->once()->andThrow(new \RuntimeException('Test mail failure'));
        });
        $this->postJson('/api/admin/security/recovery-codes/regenerate')->assertOk();
        self::assertSame(10, AdminTwoFactorRecoveryCode::query()->where('user_id', $actor->id)->count());
        $this->assertDatabaseMissing('admin_two_factor_recovery_codes', ['code_hash' => hash('sha256', 'old-recovery')]);
        self::assertSame(1, ActivityLog::query()->where('action', 'admin.two_factor.notification_failed')->count());
    }

    /** 本人用 API の Cookie 書き込みにも通常の CSRF 検証を適用する */
    public function test_cookie_security_post_requires_csrf(): void
    {
        $this->actor('totp');
        $this->app->instance('env', 'local');
        try {
            $this->postJson('/api/admin/security/reauthenticate', ['password' => 'password'], ['Origin' => PublicSiteUrl::origin()])->assertStatus(419);
        } finally {
            $this->app->instance('env', 'testing');
        }
    }
}
