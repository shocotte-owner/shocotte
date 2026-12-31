<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Domain\Authorization\Enums\AdminAuthChallengeType;
use App\Domain\Authorization\Enums\AdminTwoFactorSettingKey;
use App\Domain\Authorization\Services\AdminTotp;
use App\Domain\Setting\Services\AdminTwoFactorSettingsVersionService;
use App\Models\ActivityLog;
use App\Models\AdminAuthChallenge;
use App\Models\AdminTwoFactorCredential;
use App\Models\AdminTwoFactorRecoveryCode;
use App\Models\Setting;
use App\Models\User;
use App\Notifications\AdminEnrollmentEmailNotification;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Notification;
use Tests\TestCase;

/**
 * メール確認後の TOTP 登録準備。ログインは完了しない
 */
final class AdminTotpEnrollmentStartTest extends TestCase
{
    use RefreshDatabase;

    /** ローカル QR と手入力鍵を返し、取得 API と履歴には秘密鍵を出さない */
    public function test_start_returns_a_local_qr_without_logging_in(): void
    {
        $admin = $this->verifiedAdmin();

        $started = $this->postJson('/api/admin/login/enrollment/start')
            ->assertOk()
            ->assertJsonPath('status', 'enrollmentRequired')
            ->assertJsonPath('next', 'confirmEnrollment')
            ->assertJsonPath('user', null)
            ->assertJsonPath('maskedDestination', null);
        $this->assertStringContainsString('no-store', (string) $started->headers->get('Cache-Control'));
        $manualKey = $started->json('manualKey');
        $qr = $started->json('qrSvg');
        $this->assertIsString($manualKey);
        $this->assertSame(32, strlen($manualKey));
        $this->assertSame(1, preg_match('/\A[A-Z2-7]{32}\z/', $manualKey));
        $this->assertIsString($qr);
        $document = new \DOMDocument;
        $this->assertTrue($document->loadXML($qr, LIBXML_NONET));
        $this->assertSame('svg', $document->documentElement?->localName);
        $this->assertSame('http://www.w3.org/2000/svg', $document->documentElement?->namespaceURI);
        $this->assertStringNotContainsString($manualKey, $qr);
        $this->assertStringNotContainsString('chart.googleapis.com', $qr);
        $this->assertStringNotContainsString($manualKey, (string) ActivityLog::query()->get()->toJson());

        $challenge = AdminAuthChallenge::query()->firstOrFail();
        $this->assertSame($manualKey, $challenge->pending_secret);
        $this->assertSame(AdminAuthChallengeType::TotpEnrollment, $challenge->type);
        $this->assertNull($challenge->consumed_at);
        $expiresAt = $challenge->expires_at;
        $this->assertInstanceOf(Carbon::class, $expiresAt);
        $this->assertTrue($expiresAt->greaterThan(now()->addMinutes(9)));
        $this->assertTrue($expiresAt->lessThanOrEqualTo(now()->addMinutes(10)->addSecond()));
        $this->assertSame(0, AdminTwoFactorCredential::query()->count());
        $this->assertSame(0, AdminTwoFactorRecoveryCode::query()->count());
        $this->assertSame(0, ActivityLog::query()->where('action', 'admin.login')->count());
        $fresh = $admin->fresh();
        $this->assertInstanceOf(User::class, $fresh);
        $this->assertNull($fresh->admin_session_key);
        $this->assertMatchesRegularExpression(
            '/\A\d{6}\z/',
            app(AdminTotp::class)->currentCode($manualKey, now()->getTimestamp()),
        );

        $this->getJson('/api/auth/me')->assertJsonPath('user', null);
        $this->getJson('/api/admin/dashboard')->assertUnauthorized();
        $shown = $this->getJson('/api/admin/login/challenge')
            ->assertOk()
            ->assertJsonPath('next', 'confirmEnrollment')
            ->assertJsonMissingPath('manualKey')
            ->assertJsonMissingPath('qrSvg');
        $this->assertStringNotContainsString($manualKey, (string) $shown->getContent());

        $again = $this->postJson('/api/admin/login/enrollment/start')->assertOk();
        $this->assertNotSame($manualKey, $again->json('manualKey'));
        $this->assertSame($again->json('manualKey'), AdminAuthChallenge::query()->value('pending_secret'));
    }

    /** メール確認前、登録済み、別ブラウザー、資格の変化では準備しない */
    public function test_start_rejects_the_wrong_stage_and_changed_identity(): void
    {
        config([
            'shocotte.admin_two_factor.password_attempts_per_identifier' => 30,
            'shocotte.admin_two_factor.password_attempts_per_ip' => 30,
        ]);
        Notification::fake();
        $this->enableTwoFactor();
        $pending = User::factory()->admin()->create(['password' => 'password123']);
        $this->open($pending);
        $this->postJson('/api/admin/login/enrollment/start')
            ->assertForbidden()
            ->assertJsonPath('errorCode', 'adminLoginIneligible');
        $this->assertNull(AdminAuthChallenge::query()->value('pending_secret'));
        $this->assertNull(AdminAuthChallenge::query()->value('consumed_at'));

        $admin = $this->verifiedAdmin();
        $this->defaultCookies = [];
        $this->unencryptedCookies = [];
        $this->flushSession();
        $this->postJson('/api/admin/login/enrollment/start')
            ->assertUnauthorized()
            ->assertJsonPath('errorCode', 'challengeNotFound');

        $this->verifiedAdmin($admin);
        $admin->update(['password' => 'changed-password']);
        $this->postJson('/api/admin/login/enrollment/start')->assertForbidden();
        $this->assertNotNull(AdminAuthChallenge::query()->latest('id')->value('consumed_at'));
        $this->assertNull(AdminAuthChallenge::query()->latest('id')->value('pending_secret'));

        $admin->update(['password' => 'password123']);
        $this->verifiedAdmin($admin);
        $admin->forceFill(['admin_auth_version' => ((int) $admin->admin_auth_version) + 1])->save();
        $this->postJson('/api/admin/login/enrollment/start')->assertForbidden();

        $this->verifiedAdmin($admin);
        app(AdminTwoFactorSettingsVersionService::class)->increment();
        $this->postJson('/api/admin/login/enrollment/start')->assertForbidden();

        $enrolled = User::factory()->admin()->create(['password' => 'password123']);
        AdminTwoFactorCredential::query()->create([
            'user_id' => $enrolled->id,
            'secret' => 'JBSWY3DPEHPK3PXP',
            'confirmed_at' => now(),
        ]);
        $this->open($enrolled);
        $this->postJson('/api/admin/login/enrollment/start')->assertForbidden();
        $this->assertNull(AdminAuthChallenge::query()->where('user_id', $enrolled->id)->value('consumed_at'));
        $this->assertSame(0, ActivityLog::query()->where('action', 'admin.login')->count());
    }

    /** 初回送信は検証の IP 回数を使わず、登録開始は使う */
    public function test_start_uses_the_verify_ip_budget(): void
    {
        config(['shocotte.admin_two_factor.verify_attempts_per_ip' => 2]);
        $this->verifiedAdmin();
        $this->postJson('/api/admin/login/enrollment/start')->assertOk();
        $this->postJson('/api/admin/login/enrollment/start')
            ->assertStatus(429)
            ->assertJsonPath('errorCode', 'tooManyAttempts');
    }

    /**
     * メール確認まで進んだ管理者
     *
     * @param  User|null $user 既存の管理者。省略時は作る
     */
    private function verifiedAdmin(?User $user = null): User
    {
        Notification::fake();
        $this->enableTwoFactor();
        $admin = $user ?? User::factory()->admin()->create([
            'password' => 'password123',
            'remember_token' => null,
        ]);
        $this->open($admin);
        $code = '';
        Notification::assertSentTo(
            $admin,
            AdminEnrollmentEmailNotification::class,
            function (AdminEnrollmentEmailNotification $notification) use (&$code): bool {
                $code = $notification->code;

                return true;
            },
        );
        $this->postJson('/api/admin/login/challenge/verify', ['code' => $code])
            ->assertOk()
            ->assertJsonPath('next', 'startEnrollment');
        $this->keepBrowser();

        return $admin;
    }

    /**
     * @param User $user 対象
     */
    private function open(User $user): void
    {
        $this->postJson('/api/admin/login', [
            'email' => $user->email,
            'password' => 'password123',
        ])->assertOk();
        $this->keepBrowser();
    }

    /**
     * JSON リクエストはセッション Cookie を自分では返さないので、同じブラウザーとして付け直す
     */
    private function keepBrowser(): static
    {
        return $this->withCredentials()->withCookie(session()->getName(), session()->getId());
    }

    /**
     * TOTP を有効にする
     */
    private function enableTwoFactor(): void
    {
        Setting::query()->updateOrCreate(
            ['key' => AdminTwoFactorSettingKey::Enabled->value],
            ['value' => '1', 'public_visible' => false],
        );
        Setting::query()->where('key', AdminTwoFactorSettingKey::Method->value)->delete();
    }
}
