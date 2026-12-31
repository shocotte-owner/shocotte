<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Domain\Authorization\Dto\AdminSessionAuthProof;
use App\Domain\Authorization\Enums\AdminAuthChallengeType;
use App\Domain\Authorization\Enums\AdminSessionAuthCondition;
use App\Domain\Authorization\Services\AdminTotp;
use App\Models\ActivityLog;
use App\Models\AdminAuthChallenge;
use App\Models\AdminTwoFactorCredential;
use App\Models\Setting;
use App\Models\User;
use App\Notifications\AdminSecurityChangedNotification;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Notification;
use Laravel\Sanctum\Sanctum;
use Tests\Support\HasAdminAuthenticationArtifacts;
use Tests\Support\PublicSiteUrl;
use Tests\TestCase;

/** 他者リセットの認可・再認証・失効・通知を検証する */
final class AdminTwoFactorResetApiTest extends TestCase
{
    use HasAdminAuthenticationArtifacts;
    use RefreshDatabase;

    /** 同じブラウザーと固定時刻で操作する */
    protected function setUp(): void
    {
        parent::setUp();
        $this->travelTo(now()->startOfSecond());
        session()->start();
        $this->withCredentials()->withCookie(session()->getName(), session()->getId());
        Notification::fake();
    }

    /** 一度だけコードを返し、対象の停止状態を維持して旧認証をすべて失効する */
    public function test_reset_revokes_every_authentication_and_returns_code_once(): void
    {
        $owner = User::factory()->superuser()->create();
        $target = User::factory()->editor()->create(['login_disabled' => true]);
        $artifacts = $this->authenticationArtifacts($target);
        $version = $target->fresh()->admin_auth_version;
        $this->actingAs($owner);
        $path = '/api/admin/users/'.$target->id.'/two-factor';
        $this->getJson($path)->assertOk()->assertJsonPath('canReset', true)->assertJsonPath('enrolled', true);
        $this->postJson($path.'/reset', ['reason' => 'Lost device'])->assertForbidden()->assertJsonPath('errorCode', 'reauthRequired');
        $this->postJson('/api/admin/security/reauthenticate', ['password' => 'password'])->assertOk();
        $result = $this->postJson($path.'/reset', ['reason' => 'Lost device'])->assertOk()->assertHeader('Cache-Control', 'no-store, private');
        $plain = $result->json('recoveryCode');
        self::assertMatchesRegularExpression('/\A[0-9a-f]{64}\z/', $plain);
        $recovery = AdminAuthChallenge::query()->where('type', AdminAuthChallengeType::Recovery)->firstOrFail();
        self::assertSame(hash('sha256', $plain), $recovery->recovery_code_hash);
        self::assertTrue($recovery->expires_at->equalTo(now()->addMinutes(30)));
        self::assertStringNotContainsString($plain, $recovery->toJson());
        self::assertSame($version + 1, $target->fresh()->admin_auth_version);
        self::assertTrue($target->fresh()->login_disabled);
        $this->assertAuthenticationRevoked($target, $artifacts);
        $this->assertDatabaseMissing('admin_two_factor_credentials', ['user_id' => $target->id]);
        $this->assertDatabaseMissing('admin_two_factor_recovery_codes', ['user_id' => $target->id]);
        $this->postJson($path.'/reset', ['reason' => 'Again'])->assertForbidden();
        $this->getJson($path)->assertOk()->assertJsonMissingPath('recoveryCode')->assertJsonPath('enrolled', false);
        $this->postJson($path.'/reset/notify')->assertOk()->assertJsonMissingPath('recoveryCode');
        self::assertSame($version + 1, $target->fresh()->admin_auth_version);
        Notification::assertSentToTimes($target, AdminSecurityChangedNotification::class, 2);
        $log = ActivityLog::query()->where('action', 'admin.two_factor.reset')->firstOrFail();
        self::assertStringNotContainsString($plain, $log->toJson());
    }

    /** 一般管理者・本人・スーパーユーザ・会員へのリセットを拒否する */
    public function test_actor_and_target_boundaries(): void
    {
        $owner = User::factory()->superuser()->create();
        $target = User::factory()->editor()->create();
        $path = '/api/admin/users/'.$target->id.'/two-factor';
        $this->actingAs(User::factory()->admin()->create());
        $this->getJson($path)->assertOk()->assertJsonPath('canReset', false);
        $this->postJson($path.'/reset', ['reason' => 'Lost'])->assertForbidden();
        $this->postJson($path.'/reset/notify')->assertForbidden();
        $this->postJson('/api/auth/logout')->assertOk();
        $this->withCredentials()->withCookie(session()->getName(), session()->getId());
        $this->actingAs($owner);
        foreach ([$owner, User::factory()->superuser()->create(), User::factory()->create()] as $invalid) {
            $this->postJson('/api/admin/users/'.$invalid->id.'/two-factor/reset', ['reason' => 'Lost'])->assertForbidden();
        }
        $target->delete();
        $this->postJson($path.'/reset', ['reason' => 'Lost'])->assertNotFound();
    }

    /** 理由、再認証の期限、Cookie 認証を必須にする */
    public function test_reason_expired_proof_and_bearer_boundaries(): void
    {
        $owner = User::factory()->superuser()->create();
        $target = User::factory()->editor()->create();
        $path = '/api/admin/users/'.$target->id.'/two-factor/reset';
        $this->actingAs($owner);
        foreach (['', str_repeat('a', 1001)] as $reason) {
            $this->postJson($path, ['reason' => $reason])->assertUnprocessable()->assertJsonValidationErrors('reason');
        }
        $this->postJson('/api/admin/security/reauthenticate', ['password' => 'password'])->assertOk();
        $this->travel(5)->minutes();
        $this->postJson($path, ['reason' => 'Lost'])->assertForbidden();
        Sanctum::actingAs($owner);
        $this->postJson($path, ['reason' => 'Lost'])->assertForbidden()->assertJsonPath('errorCode', 'cookieAuthRequired');
    }

    /** 通知障害で失効を戻さず、通知だけを再試行できる */
    public function test_notification_failure_does_not_rollback_reset(): void
    {
        $owner = User::factory()->superuser()->create();
        $target = User::factory()->editor()->create();
        $artifacts = $this->authenticationArtifacts($target);
        $this->actingAs($owner);
        $this->postJson('/api/admin/security/reauthenticate', ['password' => 'password'])->assertOk();
        Notification::shouldReceive('send')->once()->andThrow(new \RuntimeException('mail unavailable'));
        $path = '/api/admin/users/'.$target->id.'/two-factor/reset';
        $this->postJson($path, ['reason' => 'Lost'])->assertOk()->assertJsonPath('status', 'reset');
        $this->assertAuthenticationRevoked($target, $artifacts);
        $this->assertDatabaseHas('activity_logs', ['action' => 'admin.two_factor.notification_failed']);
        Notification::fake();
        $this->postJson($path.'/notify')->assertOk();
        Notification::assertSentTo($target, AdminSecurityChangedNotification::class);
    }

    /** サイトで TOTP が必要な場合はパスワードだけで他者リセットできない */
    public function test_reset_requires_current_factor_after_password_confirmation(): void
    {
        Setting::query()->updateOrCreate(['key' => 'admin_two_factor_enabled'], ['value' => '1']);
        $owner = User::factory()->superuser()->create(['admin_session_key' => 'reset-owner', 'admin_session_auth_context' => 'totp']);
        $owner->refresh();
        $target = User::factory()->editor()->create();
        $totp = app(AdminTotp::class);
        $secret = $totp->generateSecret();
        AdminTwoFactorCredential::query()->create(['user_id' => $owner->id, 'secret' => $secret, 'confirmed_at' => now()]);
        $proof = new AdminSessionAuthProof($owner->id, $owner->admin_auth_version, 0, AdminSessionAuthCondition::Totp, now());
        $this->actingAs($owner)->withSession(['admin.session_key' => 'reset-owner', AdminSessionAuthProof::SESSION_KEY => $proof->toSession()]);
        $path = '/api/admin/users/'.$target->id.'/two-factor/reset';
        $this->postJson('/api/admin/security/reauthenticate', ['password' => 'password'])->assertOk()->assertJsonPath('status', 'codeRequired');
        $this->postJson($path, ['reason' => 'Lost device'])->assertForbidden();
        $this->postJson('/api/admin/security/reauthenticate', ['password' => 'password', 'code' => $totp->currentCode($secret, now()->getTimestamp())])->assertOk();
        $this->postJson($path, ['reason' => 'Lost device'])->assertOk();
    }

    /** リセット・再通知の書き込みにも CSRF を必須にする */
    public function test_reset_and_notification_require_csrf_and_notification_is_limited(): void
    {
        $this->actingAs(User::factory()->superuser()->create());
        $target = User::factory()->editor()->create();
        $path = '/api/admin/users/'.$target->id.'/two-factor/reset';
        $this->app->instance('env', 'local');
        try {
            foreach ([$path, $path.'/notify'] as $url) {
                $this->postJson($url, ['reason' => 'Lost'], ['Origin' => PublicSiteUrl::origin()])->assertStatus(419);
            }
        } finally {
            $this->app->instance('env', 'testing');
        }
        for ($attempt = 0; $attempt < 5; $attempt++) {
            $this->postJson($path.'/notify')->assertForbidden();
        }
        $this->postJson($path.'/notify')->assertTooManyRequests();
    }
}
