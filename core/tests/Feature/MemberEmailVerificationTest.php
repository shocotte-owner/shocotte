<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Domain\Member\Builders\MemberEmailVerificationUrl;
use App\Domain\Member\Services\MemberIntendedPath;
use App\Domain\Setting\Services\SettingWriteService;
use App\Enums\MemberEmailVerificationSettingKey;
use App\Enums\RoleSlug;
use App\Models\Setting;
use App\Models\User;
use App\Notifications\MemberVerifyEmailNotification;
use Exception;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\URL;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

/**
 * 会員メールアドレス確認
 */
class MemberEmailVerificationTest extends TestCase
{
    use RefreshDatabase;

    /** {@inheritDoc} */
    protected function setUp(): void
    {
        parent::setUp();
        (new SettingWriteService)->ensureRegisteredKeysExist();
    }

    /** 確認 OFF 時は登録直後にログインできる */
    public function test_register_logs_in_when_verification_disabled(): void
    {
        $this->disableMemberEmailVerification();
        $this->withSession([]);

        $this->postJson('/api/member/register', [
            'email' => 'off@example.com',
            'password' => 'password123',
        ])
            ->assertCreated()
            ->assertJsonPath('user.email', 'off@example.com')
            ->assertJsonMissingPath('emailVerificationRequired');

        $this->assertAuthenticated('web');
    }

    /** 既定 ON では通知を送りセッションを作らない */
    public function test_register_requires_verification_when_enabled(): void
    {
        Notification::fake();
        $this->withSession([]);

        $this->postJson('/api/member/register', [
            'email' => 'verify@example.com',
            'password' => 'password123',
        ])
            ->assertCreated()
            ->assertJsonPath('emailVerificationRequired', true)
            ->assertJsonMissingPath('user');

        $this->assertGuest('web');

        $user = User::query()->where('email', 'verify@example.com')->firstOrFail();
        $this->assertNull($user->email_verified_at);
        Notification::assertSentTo($user, MemberVerifyEmailNotification::class);
    }

    /** 既定 ON かつ未確認はログイン 422 */
    public function test_login_rejected_when_unverified(): void
    {
        $user = User::factory()->create([
            'role' => RoleSlug::Customer->value,
            'email' => 'unverified@example.com',
            'password' => 'password123',
            'email_verified_at' => null,
        ]);

        $this->withSession([]);

        $this->postJson('/api/member/login', [
            'email' => $user->email,
            'password' => 'password123',
        ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['email']);

        $this->assertGuest('web');
    }

    /** 署名付きリンクで email_verified_at が入る */
    public function test_signed_verify_marks_email_verified(): void
    {
        $user = User::factory()->create([
            'role' => RoleSlug::Customer->value,
            'email_verified_at' => null,
        ]);

        $url = MemberEmailVerificationUrl::for($user);
        $this->assertStringStartsWith(
            rtrim((string) config('shocotte.front_url'), '/'),
            $url,
        );

        $path = parse_url($url, PHP_URL_PATH).'?'.parse_url($url, PHP_URL_QUERY);
        $response = $this->get($path);
        $response->assertRedirect();
        $this->assertStringContainsString('verified=1', (string) $response->headers->get('Location'));
        $this->assertNotNull($user->fresh()->email_verified_at);
        $this->assertStringNotContainsString('redirect=', $url);
    }

    /** 登録時の戻り先はセッションに残り、確認後のログイン URL へ載せ替える */
    public function test_verify_moves_session_intended_path_onto_login_query(): void
    {
        Notification::fake();
        $this->withSession([]);

        $this->postJson('/api/member/register', [
            'email' => 'back@example.com',
            'password' => 'password123',
            'redirect' => '/shop/checkout',
        ])
            ->assertCreated()
            ->assertJsonPath('emailVerificationRequired', true);

        $this->assertSame('/shop/checkout', session(MemberIntendedPath::SESSION_KEY));

        $user = User::query()->where('email', 'back@example.com')->firstOrFail();
        $url = MemberEmailVerificationUrl::for($user);
        $this->assertStringNotContainsString('redirect=', $url);

        $path = parse_url($url, PHP_URL_PATH).'?'.parse_url($url, PHP_URL_QUERY);
        $response = $this->withUnencryptedCookie(
            (string) config('session.cookie'),
            session()->getId(),
        )->get($path);
        $response->assertRedirect();
        $location = (string) $response->headers->get('Location');
        parse_str((string) parse_url($location, PHP_URL_QUERY), $query);
        $this->assertSame('1', $query['verified'] ?? null);
        $this->assertSame('/shop/checkout', $query['redirect'] ?? null);
        $this->assertFalse(session()->has(MemberIntendedPath::SESSION_KEY));
    }

    /** 確認前のログイン拒否でも注文完了セッションと確認後の戻り先を維持する */
    public function test_unverified_login_preserves_order_and_registration_return_path(): void
    {
        Notification::fake();
        $returnPath = '/shop/order-complete/documents/receipt';
        $this->withSession(['ec.order_complete_number' => 'ORDER-123']);
        $this->postJson('/api/member/register', [
            'email' => 'order-return@example.com',
            'password' => 'password123',
            'redirect' => $returnPath,
        ])->assertCreated();
        $this->postJson('/api/member/login', [
            'email' => 'order-return@example.com',
            'password' => 'password123',
        ])->assertUnprocessable()->assertSessionHas(MemberIntendedPath::SESSION_KEY, $returnPath)
            ->assertSessionHas('ec.order_complete_number', 'ORDER-123');
        $this->assertGuest('web');

        $user = User::query()->where('email', 'order-return@example.com')->firstOrFail();
        $url = MemberEmailVerificationUrl::for($user);
        $this->assertStringNotContainsString('redirect=', $url);
        $path = parse_url($url, PHP_URL_PATH).'?'.parse_url($url, PHP_URL_QUERY);
        $response = $this->withUnencryptedCookie((string) config('session.cookie'), session()->getId())->get($path);
        $response->assertRedirect();
        parse_str((string) parse_url((string) $response->headers->get('Location'), PHP_URL_QUERY), $query);
        $this->assertSame($returnPath, $query['redirect'] ?? null);
        $this->postJson('/api/member/login', [
            'email' => $user->email,
            'password' => 'password123',
        ])->assertOk()->assertSessionHas('ec.order_complete_number', 'ORDER-123');
        $this->assertAuthenticated('web');
    }

    /** 外部 redirect はセッションに残さない */
    public function test_register_ignores_external_redirect(): void
    {
        Notification::fake();
        $this->withSession([]);

        $this->postJson('/api/member/register', [
            'email' => 'unsafe@example.com',
            'password' => 'password123',
            'redirect' => 'https://attacker.example/phishing',
        ])->assertCreated();

        $this->assertFalse(session()->has(MemberIntendedPath::SESSION_KEY));
    }

    /** 不正 hash では確認されない */
    public function test_verify_rejects_invalid_hash(): void
    {
        $user = User::factory()->create([
            'role' => RoleSlug::Customer->value,
            'email_verified_at' => null,
        ]);

        $url = URL::temporarySignedRoute(
            'member.verification.verify',
            now()->addMinutes(60),
            [
                'id' => $user->id,
                'hash' => sha1('wrong-email'),
            ],
            absolute: false,
        );

        $response = $this->get($url);
        $response->assertRedirect();
        $this->assertStringContainsString('verified=0', (string) $response->headers->get('Location'));
        $this->assertNull($user->fresh()->email_verified_at);
    }

    /** 公開 settings: 会員 OFF 時は確認フラグも 0 */
    public function test_public_settings_force_verification_off_when_member_disabled(): void
    {
        Setting::query()->where('key', 'member_enabled')->update(['value' => '0']);
        Setting::query()
            ->where('key', MemberEmailVerificationSettingKey::Enabled->value)
            ->update(['value' => '1']);

        $this->getJson('/api/settings')
            ->assertOk()
            ->assertJsonPath('memberEmailVerificationEnabled', '0');
    }

    /** 設定トグル保存・メールプレビュー 200 */
    public function test_admin_can_save_toggle_and_preview_verification_mail(): void
    {
        Sanctum::actingAs(User::factory()->admin()->create());

        $this->putJson('/api/admin/settings', [
            'settings' => [
                'memberEmailVerificationEnabled' => '1',
            ],
        ])->assertOk();

        $this->assertSame(
            '1',
            Setting::query()
                ->where('key', MemberEmailVerificationSettingKey::Enabled->value)
                ->value('value'),
        );

        $html = $this->postJson('/api/admin/settings/mail/preview/email-verification', [
            'settings' => [
                'memberVerifyEmailSubject' => 'VerifyPreviewToken',
            ],
        ])
            ->assertOk()
            ->json('html');

        $this->assertIsString($html);
        $this->assertStringContainsString('VerifyPreviewToken', $html);
    }

    /** 再送 API は常に ok
     *
     * @throws Exception 失敗した場合.
     */
    public function test_resend_always_returns_ok(): void
    {
        Notification::fake();

        $user = User::factory()->create([
            'role' => RoleSlug::Customer->value,
            'email' => 'resend@example.com',
            'email_verified_at' => null,
        ]);

        $this->postJson('/api/member/email/verification-notification', [
            'email' => $user->email,
        ])->assertOk()->assertJsonPath('ok', true);

        Notification::assertSentTo($user, MemberVerifyEmailNotification::class);

        $this->postJson('/api/member/email/verification-notification', [
            'email' => 'missing@example.com',
        ])->assertOk()->assertJsonPath('ok', true);
    }
}
