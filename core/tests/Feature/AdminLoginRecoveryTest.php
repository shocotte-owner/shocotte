<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Domain\Authorization\Enums\AdminAuthChallengeType;
use App\Domain\Authorization\Services\AdminTotp;
use App\Models\AdminAuthChallenge;
use App\Models\AdminTwoFactorCredential;
use App\Models\AdminTwoFactorRecoveryCode;
use App\Notifications\AdminLoginEmailCodeNotification;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Notification;
use Tests\Support\InteractsWithAdminTwoFactorRecovery;
use Tests\TestCase;

/** 復旧コードから再登録・保存確認まで未認証を維持する */
final class AdminLoginRecoveryTest extends TestCase
{
    use InteractsWithAdminTwoFactorRecovery;
    use RefreshDatabase;

    /** 時刻とブラウザーを固定する */
    protected function setUp(): void
    {
        parent::setUp();
        $this->travelTo(now()->startOfSecond());
        session()->start();
        $this->keepRecoveryBrowser();
        Notification::fake();
    }

    /** TOTP を再登録し、コード保存を確認するまでログインできない */
    public function test_totp_recovery_requires_enrollment_and_acknowledgement(): void
    {
        [, $target, $code] = $this->resetUser();
        $this->recoveryPasswordLogin($target);
        $this->postJson('/api/admin/login/recovery', ['code' => $code])->assertOk()->assertJsonPath('next', 'startEnrollment');
        $this->keepRecoveryBrowser();
        $this->assertGuest('web');
        $recovery = AdminAuthChallenge::query()->where('type', AdminAuthChallengeType::Recovery)->firstOrFail();
        self::assertNotNull($recovery->consumed_at);
        self::assertNull($recovery->recovery_code_hash);
        $this->postJson('/api/admin/login/recovery', ['code' => $code])->assertUnauthorized();
        $secret = $this->postJson('/api/admin/login/enrollment/start')->assertOk()->json('manualKey');
        $this->keepRecoveryBrowser();
        $codes = $this->postJson('/api/admin/login/enrollment/confirm', ['code' => app(AdminTotp::class)->currentCode($secret, now()->getTimestamp())])->assertOk()->assertJsonPath('next', 'acknowledgeEnrollment')->json('recoveryCodes');
        $this->keepRecoveryBrowser();
        self::assertCount(10, $codes);
        $this->assertGuest('web');
        self::assertNull(AdminTwoFactorCredential::query()->where('user_id', $target->id)->firstOrFail()->confirmed_at);
        $this->postJson('/api/admin/login/enrollment/acknowledge')->assertOk()->assertJsonPath('status', 'authenticated');
        $this->assertAuthenticatedAs($target, 'web');
        self::assertNotNull(AdminTwoFactorCredential::query()->where('user_id', $target->id)->firstOrFail()->confirmed_at);
    }

    /** メール方式の復旧でもコードの保存確認を省略しない */
    public function test_email_recovery_issues_personal_codes_and_waits_for_acknowledgement(): void
    {
        [, $target, $code] = $this->resetUser('email');
        $this->recoveryPasswordLogin($target);
        AdminTwoFactorRecoveryCode::query()->create(['user_id' => $target->id, 'code_hash' => hash('sha256', 'previously-displayed')]);
        $result = $this->postJson('/api/admin/login/recovery', ['code' => strtoupper($code)])->assertOk()->assertJsonPath('next', 'acknowledgeEnrollment');
        $this->keepRecoveryBrowser();
        self::assertCount(10, $result->json('recoveryCodes'));
        $this->assertDatabaseMissing('admin_two_factor_recovery_codes', ['user_id' => $target->id, 'code_hash' => hash('sha256', 'previously-displayed')]);
        self::assertSame(10, AdminTwoFactorRecoveryCode::query()->where('user_id', $target->id)->count());
        $this->assertGuest('web');
        $this->postJson('/api/admin/login/recovery', ['code' => $code])->assertUnprocessable();
        $this->getJson('/api/admin/login/challenge')->assertOk()->assertJsonMissingPath('recoveryCodes');
        $this->postJson('/api/admin/login/enrollment/acknowledge')->assertOk()->assertJsonPath('status', 'authenticated');
        $this->recoveryPasswordLogin($target);
        $this->getJson('/api/admin/login/challenge')->assertOk()->assertJsonPath('next', 'verifyCode');
        $this->assertGuest('web');
    }

    /** 通常ログイン後も未使用の復旧コードは新しい保存確認を必要とする */
    public function test_recovery_after_regular_email_login_requires_new_acknowledgement(): void
    {
        [, $target, $code] = $this->resetUser('email');
        $this->recoveryPasswordLogin($target);
        $notification = Notification::sent($target, AdminLoginEmailCodeNotification::class)->last();
        self::assertInstanceOf(AdminLoginEmailCodeNotification::class, $notification);
        $first = $this->postJson('/api/admin/login/challenge/verify', ['code' => $notification->code])->assertOk()->json('recoveryCodes');
        $this->keepRecoveryBrowser();
        $this->postJson('/api/admin/login/enrollment/acknowledge')->assertOk()->assertJsonPath('status', 'authenticated');
        $this->keepRecoveryBrowser();
        $this->recoveryPasswordLogin($target);
        $new = $this->postJson('/api/admin/login/recovery', ['code' => $code])->assertOk()->assertJsonPath('next', 'acknowledgeEnrollment')->json('recoveryCodes');
        self::assertCount(10, $new);
        self::assertSame([], array_intersect($first, $new));
        $this->assertGuest('web');
        $this->keepRecoveryBrowser();
        $this->postJson('/api/admin/login/enrollment/acknowledge')->assertOk()->assertJsonPath('status', 'authenticated');
    }
}
