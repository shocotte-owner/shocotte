<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Domain\Authorization\Enums\AdminAuthChallengeType;
use App\Domain\Authorization\Services\AdminAuthenticationInvalidator;
use App\Models\AdminAuthChallenge;
use App\Models\Setting;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Notification;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\Support\InteractsWithAdminTwoFactorRecovery;
use Tests\TestCase;

/** 復旧の本人・ブラウザー・期限・認証条件・再試行の境界 */
final class AdminLoginRecoveryBoundaryTest extends TestCase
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

    /**
     * @return iterable<string, array{array<string, mixed>}>
     */
    public static function invalidRecovery(): iterable
    {
        yield '期限丁度' => [['expires_at' => 'expired']];
        yield '消費済み' => [['consumed_at' => 'expired']];
        yield '別用途' => [['type' => AdminAuthChallengeType::SettingsReauth]];
        yield '旧認証世代' => [['admin_auth_version' => 99]];
        yield '旧設定世代' => [['settings_version' => 99]];
        yield '旧パスワード' => [['credentials_fingerprint' => 'old']];
        yield '旧アドレス' => [['destination_hash' => 'old']];
    }

    /**
     * @param array<string, mixed> $invalid 不一致にする属性
     */
    #[DataProvider('invalidRecovery')]
    public function test_invalid_recovery_cannot_be_consumed(array $invalid): void
    {
        [, $target, $code] = $this->resetUser();
        $this->recoveryPasswordLogin($target);
        $row = AdminAuthChallenge::query()->where('type', AdminAuthChallengeType::Recovery)->firstOrFail();
        $row->forceFill(array_map(static fn (mixed $value): mixed => $value === 'expired' ? now() : $value, $invalid))->save();
        $this->postJson('/api/admin/login/recovery', ['code' => $code])->assertUnprocessable();
        $this->assertGuest('web');
    }

    /** 別ユーザー・別ブラウザー・パスワード確認前では利用できない */
    public function test_user_browser_and_password_binding(): void
    {
        [, $target, $code] = $this->resetUser();
        $other = User::factory()->editor()->create();
        $this->recoveryPasswordLogin($other);
        $this->postJson('/api/admin/login/recovery', ['code' => $code])->assertUnprocessable();
        $this->recoveryPasswordLogin($target);
        $this->withCredentials()->withCookie(session()->getName(), 'different-browser');
        $this->postJson('/api/admin/login/recovery', ['code' => $code])->assertUnauthorized();
        self::assertNull(AdminAuthChallenge::query()->where('type', AdminAuthChallengeType::Recovery)->firstOrFail()->consumed_at);
    }

    /** 誤ったコードの五回目で要求を閉じ、新しい正しいコードでも利用させない */
    public function test_failed_attempt_limit_closes_login_request(): void
    {
        [, $target, $code] = $this->resetUser();
        $this->recoveryPasswordLogin($target);
        for ($attempt = 0; $attempt < 5; $attempt++) {
            $this->postJson('/api/admin/login/recovery', ['code' => str_repeat('0', 64)])->assertUnprocessable();
        }
        $this->postJson('/api/admin/login/recovery', ['code' => $code])->assertUnauthorized();
        $this->assertGuest('web');
    }

    /** リセット・資格変更・設定変更が先に確定した要求は復旧を続けられない */
    public function test_invalidation_and_setting_change_reject_pending_recovery(): void
    {
        [, $target, $code] = $this->resetUser();
        $this->recoveryPasswordLogin($target);
        Setting::query()->updateOrCreate(['key' => 'admin_two_factor_settings_version'], ['value' => '1']);
        $this->postJson('/api/admin/login/recovery', ['code' => $code])->assertForbidden();
        app(AdminAuthenticationInvalidator::class)->invalidate($target, true);
        $this->postJson('/api/admin/login/recovery', ['code' => $code])->assertUnauthorized();
        $this->assertGuest('web');
    }
}
