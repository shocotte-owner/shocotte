<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Domain\Authorization\Enums\AdminAuthChallengeType;
use App\Domain\Authorization\Services\AdminTotp;
use App\Models\ActivityLog;
use App\Models\AdminAuthChallenge;
use App\Models\AdminTwoFactorCredential;
use App\Models\AdminTwoFactorRecoveryCode;
use App\Models\User;
use App\Notifications\AdminSecurityChangedNotification;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Notification;
use Laravel\Sanctum\Sanctum;
use Tests\Support\InteractsWithAdminSecurity;
use Tests\TestCase;

/** 本人用セキュリティの認可・期限・単回操作を検証する */
final class AdminSecurityApiTest extends TestCase
{
    use InteractsWithAdminSecurity;
    use RefreshDatabase;

    /** 同じ Cookie と固定した秒単位の時刻で検証する */
    protected function setUp(): void
    {
        parent::setUp();
        $this->travelTo(now()->startOfSecond());
        session()->start();
        $this->withCredentials()->withCookie(session()->getName(), session()->getId());
        Notification::fake();
    }

    /** 編集者は管理権限なしで本人状態を読めるが、認証情報は返さない */
    public function test_editor_can_read_own_state_without_settings_or_users_permissions(): void
    {
        $this->actingAs(User::factory()->editor()->create());
        $response = $this->getJson('/api/admin/security')->assertOk()->assertHeader('Cache-Control', 'no-store, private');
        $response->assertJsonPath('enabled', false)->assertJsonPath('canEnroll', false)->assertJsonPath('recoveryCodesRemaining', 0);
        self::assertArrayNotHasKey('manualKey', $response->json());
        self::assertArrayNotHasKey('recoveryCodes', $response->json());
        $this->postJson('/api/admin/security/reauthenticate', ['password' => 'password'])->assertOk();
        $this->postJson('/api/admin/security/enrollment/start')->assertForbidden();
    }

    /** ゲスト・会員・PAT・MCP Bearer に個人用操作を許可しない */
    public function test_access_boundary_rejects_guest_member_and_bearer_tokens(): void
    {
        $this->getJson('/api/admin/security')->assertUnauthorized();
        $this->actingAs(User::factory()->create());
        $this->getJson('/api/admin/security')->assertForbidden();
    }

    /** 個人アクセストークンで本人用情報や操作を利用できない */
    public function test_personal_access_token_is_rejected(): void
    {
        Sanctum::actingAs(User::factory()->admin()->create());
        $this->getJson('/api/admin/security')->assertForbidden()->assertJsonPath('errorCode', 'cookieAuthRequired');
        $this->postJson('/api/admin/security/recovery-codes/regenerate')->assertForbidden();
    }

    /** 管理 Cookie があっても MCP OAuth の Bearer では本人用操作を利用できない */
    public function test_mcp_bearer_is_rejected(): void
    {
        $this->actingAs(User::factory()->editor()->create());
        $this->getJson('/api/admin/security', ['Authorization' => 'Bearer header.payload.signature'])->assertForbidden()->assertJsonPath('errorCode', 'cookieAuthRequired');
    }

    /** 入力の対象指定や全体設定変更を受け付けず、確認コードの型も検証する */
    public function test_request_contract_rejects_target_and_global_settings(): void
    {
        $this->actor('totp');
        foreach ([['userId' => 99], ['user_id' => 99], ['method' => 'email'], ['enabled' => false]] as $input) {
            $this->postJson('/api/admin/security/reauthenticate', ['password' => 'password'] + $input)->assertUnprocessable();
        }
        $this->postJson('/api/admin/security/enrollment/confirm', ['code' => 123456])->assertUnprocessable()->assertJsonValidationErrors('code');
    }

    /** 再認証せずに認証情報を書き換えられない */
    public function test_sensitive_operations_require_current_password_and_factor(): void
    {
        $this->actor('totp');
        foreach (['enrollment/start', 'enrollment/confirm', 'enrollment/acknowledge', 'email/send', 'email/confirm', 'recovery-codes/regenerate'] as $path) {
            $this->postJson('/api/admin/security/'.$path, ['code' => '123456'])->assertForbidden()->assertJsonPath('errorCode', 'reauthRequired');
        }
        $this->postJson('/api/admin/security/reauthenticate', ['password' => 'wrong'])->assertUnprocessable();
    }

    /** 新しいコードは確認後に一度だけ表示し、保存確認まで既存情報を維持する */
    public function test_totp_reenrollment_is_staged_and_commits_once(): void
    {
        $actor = $this->actor('totp');
        $old = AdminTwoFactorCredential::query()->where('user_id', $actor->id)->firstOrFail()->secret;
        $this->reauthenticate($actor);
        $start = $this->postJson('/api/admin/security/enrollment/start')->assertOk()->assertJsonPath('status', 'enrollment');
        $secret = $start->json('manualKey');
        $codes = $this->postJson('/api/admin/security/enrollment/confirm', ['code' => app(AdminTotp::class)->currentCode($secret, now()->getTimestamp())])->assertOk()->json('recoveryCodes');
        self::assertCount(10, $codes);
        self::assertSame($old, AdminTwoFactorCredential::query()->where('user_id', $actor->id)->firstOrFail()->secret);
        $this->assertDatabaseHas('admin_two_factor_recovery_codes', ['code_hash' => hash('sha256', 'old-recovery')]);
        $this->postJson('/api/admin/security/enrollment/confirm', ['code' => app(AdminTotp::class)->currentCode($secret, now()->getTimestamp())])->assertForbidden();
        $this->getJson('/api/admin/security')->assertOk()->assertJsonMissingPath('manualKey')->assertJsonMissingPath('recoveryCodes');
        $this->postJson('/api/admin/security/enrollment/acknowledge')->assertOk()->assertJsonPath('status', 'completed')->assertJsonMissingPath('notice');
        self::assertSame($secret, AdminTwoFactorCredential::query()->where('user_id', $actor->id)->firstOrFail()->secret);
        $this->assertDatabaseMissing('admin_two_factor_recovery_codes', ['code_hash' => hash('sha256', 'old-recovery')]);
        foreach ($codes as $code) {
            $this->assertDatabaseHas('admin_two_factor_recovery_codes', ['user_id' => $actor->id, 'code_hash' => hash('sha256', $code)]);
        }
        $this->actingAs($actor->fresh());
        $this->postJson('/api/admin/security/enrollment/acknowledge')->assertForbidden();
        $this->getJson('/api/admin/security')->assertOk()->assertJsonPath('recoveryCodesRemaining', 10)->assertJsonPath('reauthenticated', false);
        Notification::assertSentTo($actor, AdminSecurityChangedNotification::class);
    }

    /** 再登録の準備をやり直しても既存鍵やコードは失わない */
    public function test_restarting_enrollment_preserves_existing_credentials(): void
    {
        $actor = $this->actor('totp');
        $this->reauthenticate($actor);
        $first = $this->postJson('/api/admin/security/enrollment/start')->assertOk()->json('manualKey');
        $second = $this->postJson('/api/admin/security/enrollment/start')->assertOk()->json('manualKey');
        self::assertNotSame($first, $second);
        self::assertSame(1, AdminTwoFactorCredential::query()->count());
        self::assertSame(1, AdminTwoFactorRecoveryCode::query()->count());
        $this->postJson('/api/admin/security/enrollment/confirm', ['code' => $this->wrongTotpCode($second)])->assertUnprocessable();
    }

    /** 再認証の期限・本人・用途・ブラウザー・資格条件の食い違いを拒否する */
    public function test_proof_binding_and_expiration_cannot_be_bypassed(): void
    {
        $actor = $this->actor('totp');
        $this->reauthenticate($actor);
        $proof = AdminAuthChallenge::query()->where('type', AdminAuthChallengeType::SecurityReauth)->whereNotNull('verified_at')->firstOrFail();
        foreach ([['type' => AdminAuthChallengeType::SettingsReauth], ['user_id' => User::factory()->editor()->create()->id], ['session_id' => 'other'], ['admin_auth_version' => 9], ['settings_version' => 9], ['credentials_fingerprint' => 'other'], ['destination_hash' => 'other'], ['expires_at' => now()], ['verified_at' => now()->addSecond()]] as $invalid) {
            $before = $proof->getAttributes();
            $proof->forceFill($invalid)->save();
            $this->postJson('/api/admin/security/recovery-codes/regenerate')->assertForbidden();
            $proof->setRawAttributes($before)->save();
        }
        $this->travel(5)->minutes();
        $this->postJson('/api/admin/security/enrollment/start')->assertForbidden();
        self::assertSame(1, AdminTwoFactorRecoveryCode::query()->count());
    }

    /** 有効な新しい鍵があっても要求期限を過ぎた保存確認を拒否する */
    public function test_expired_or_cross_purpose_enrollment_cannot_commit(): void
    {
        $actor = $this->actor('totp');
        $this->reauthenticate($actor);
        $secret = $this->postJson('/api/admin/security/enrollment/start')->assertOk()->json('manualKey');
        $this->postJson('/api/admin/security/enrollment/confirm', ['code' => app(AdminTotp::class)->currentCode($secret, now()->getTimestamp())])->assertOk();
        $challenge = AdminAuthChallenge::query()->where('type', AdminAuthChallengeType::SecurityEnrollment)->firstOrFail();
        $challenge->forceFill(['expires_at' => now()])->save();
        $this->postJson('/api/admin/security/enrollment/acknowledge')->assertForbidden();
        self::assertSame(1, AdminTwoFactorRecoveryCode::query()->count());
        self::assertSame(0, ActivityLog::query()->where('action', 'admin.two_factor.enrolled')->count());
    }

    /** メールを再認証してコードを再発行し、旧コードと再認証を失効する */
    public function test_email_reauthentication_and_recovery_regeneration(): void
    {
        $actor = $this->actor('email');
        $this->reauthenticate($actor);
        $this->postJson('/api/admin/security/enrollment/start')->assertForbidden();
        $result = $this->postJson('/api/admin/security/recovery-codes/regenerate')->assertOk()->assertJsonPath('status', 'recoveryCodes');
        self::assertCount(10, $result->json('recoveryCodes'));
        $this->assertDatabaseMissing('admin_two_factor_recovery_codes', ['code_hash' => hash('sha256', 'old-recovery')]);
        $this->actingAs($actor->fresh());
        $this->postJson('/api/admin/security/recovery-codes/regenerate')->assertForbidden();
        $this->getJson('/api/admin/security')->assertOk()->assertJsonMissingPath('recoveryCodes')->assertJsonPath('recoveryCodesRemaining', 10);
        self::assertSame(1, ActivityLog::query()->where('action', 'admin.two_factor.recovery_codes_regenerated')->count());
        Notification::assertSentTo($actor, AdminSecurityChangedNotification::class);
    }

    /** メール受信確認は別用途のコードを拒否し、同じコードも二回消費できない */
    public function test_email_confirmation_is_separate_from_reauthentication(): void
    {
        $actor = $this->actor('email');
        $this->reauthenticate($actor);
        $this->postJson('/api/admin/security/email/send')->assertOk()->assertJsonPath('status', 'codeRequired');
        $code = $this->emailCode($actor);
        $this->postJson('/api/admin/security/email/send')->assertStatus(429);
        $this->postJson('/api/admin/security/email/confirm', ['code' => $code])->assertOk()->assertJsonPath('status', 'completed');
        $this->postJson('/api/admin/security/email/confirm', ['code' => $code])->assertForbidden();
    }

    /** 環境変数による本人救済はスーパーユーザにだけ適用する */
    public function test_superuser_environment_recovery_is_not_available_to_normal_admin(): void
    {
        config(['shocotte.admin_two_factor.superuser_disabled' => true]);
        $actor = $this->actor('totp', true);
        $this->postJson('/api/admin/security/reauthenticate', ['password' => 'password'])->assertOk()->assertJsonPath('status', 'reauthenticated');
        $this->getJson('/api/admin/security')->assertOk()->assertJsonPath('environmentBypass', true);
        self::assertSame(1, ActivityLog::query()->where('action', 'admin.two_factor.environment_bypass')->count());
    }

    /** リカバリーコードは一度使ったら同じ再認証で使えない */
    public function test_recovery_code_is_single_use_for_reauthentication(): void
    {
        $actor = $this->actor('totp');
        $this->postJson('/api/admin/security/reauthenticate', ['password' => 'password'])->assertOk();
        $this->postJson('/api/admin/security/reauthenticate', ['password' => 'password', 'code' => 'old-recovery'])->assertOk();
        $this->postJson('/api/admin/security/reauthenticate', ['password' => 'password'])->assertOk();
        $this->postJson('/api/admin/security/reauthenticate', ['password' => 'password', 'code' => 'old-recovery'])->assertUnprocessable();
        Notification::assertSentTo($actor, AdminSecurityChangedNotification::class);
    }
}
