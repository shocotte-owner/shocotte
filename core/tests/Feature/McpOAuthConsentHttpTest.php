<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Domain\Authorization\Services\AdminTotp;
use App\Enums\RoleSlug;
use App\Models\AdminTwoFactorCredential;
use App\Models\OAuthGrant;
use App\Models\Setting;
use App\Models\User;
use Database\Seeders\McpOAuthClientSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Passport\Passport;
use Laravel\Sanctum\Sanctum;
use OpenSSLAsymmetricKey;
use Tests\Support\PublicSiteUrl;
use Tests\TestCase;

/**
 * OAuth 同意用 HTTP（preview／approve／deny）契約
 */
final class McpOAuthConsentHttpTest extends TestCase
{
    use RefreshDatabase;

    private const string VERIFIER = 'test-verifier-abcdefghijklmnopqrstuvwxyz-0123456789-ABCDE';

    /** @var array{private: string, public: string}|null */
    private static ?array $keys = null;

    /** OAuth 鍵と Cursor public client を準備 */
    protected function setUp(): void
    {
        parent::setUp();
        $this->configureOAuthKeys();
        $this->seed(McpOAuthClientSeeder::class);
    }

    /** 未認証は 401 */
    public function test_preview_requires_authentication(): void
    {
        $this->getJson('/api/oauth/authorization?'.$this->queryString())
            ->assertUnauthorized();
    }

    /** 会員ロールは同意 API に進めない */
    public function test_member_cannot_preview_authorization(): void
    {
        $this->actingAs(User::factory()->create([
            'role' => RoleSlug::Customer->value,
        ]));

        $this->getJson('/api/oauth/authorization?'.$this->queryString())
            ->assertForbidden();
    }

    /** 不正な認可クエリは 400 で認可コードを出さない */
    public function test_preview_rejects_invalid_authorization_query(): void
    {
        $this->actingAs(User::factory()->admin()->create());

        $this->getJson('/api/oauth/authorization?'.$this->queryString([
            'code_challenge_method' => 'plain',
        ]))
            ->assertStatus(400)
            ->assertJsonPath('error', 'invalid_request');

        $this->getJson('/api/oauth/authorization?'.$this->queryString([
            'resource' => null,
        ]))
            ->assertStatus(400)
            ->assertJsonPath('error', 'invalid_request');

        $this->getJson('/api/oauth/authorization?'.$this->queryString([
            'redirect_uri' => 'https://evil.example/callback',
        ]))
            ->assertStatus(401)
            ->assertJsonPath('error', 'invalid_client');
    }

    /** プレビューは client／resource／scope／公開権限を返す */
    public function test_preview_returns_consent_payload(): void
    {
        $this->actingAs(User::factory()->admin()->create());

        $this->getJson('/api/oauth/authorization?'.$this->queryString())
            ->assertOk()
            ->assertJsonPath('clientId', (string) config('mcp_oauth.cursorClient.id'))
            ->assertJsonPath('clientName', 'Cursor')
            ->assertJsonPath('resource', PublicSiteUrl::mcpTheme())
            ->assertJsonPath('resourceKind', 'theme')
            ->assertJsonPath('scopes.0.id', 'mcp:theme:read')
            ->assertJsonPath('publishRequested', false)
            ->assertJsonPath('userCanPublish', true)
            ->assertJsonStructure(['authorizationId']);
    }

    /** VS Code の client id では同意画面に VS Code と出る */
    public function test_preview_returns_vs_code_client_name(): void
    {
        $this->actingAs(User::factory()->admin()->create());

        $this->getJson('/api/oauth/authorization?'.$this->queryString([
            'client_id' => (string) config('mcp_oauth.clients.vsCode.id'),
            'redirect_uri' => 'http://127.0.0.1:33418/',
        ]))
            ->assertOk()
            ->assertJsonPath('clientId', (string) config('mcp_oauth.clients.vsCode.id'))
            ->assertJsonPath('clientName', 'VS Code');
    }

    /** VS Code の戻り先に末尾スラッシュが無い URL は拒否する */
    public function test_preview_rejects_vs_code_redirect_without_trailing_slash(): void
    {
        $this->actingAs(User::factory()->admin()->create());

        $this->getJson('/api/oauth/authorization?'.$this->queryString([
            'client_id' => (string) config('mcp_oauth.clients.vsCode.id'),
            'redirect_uri' => 'http://127.0.0.1:33418',
        ]))
            ->assertStatus(401)
            ->assertJsonPath('error', 'invalid_client');
    }

    /** Claude Code の client id では同意画面に Claude Code と出る */
    public function test_preview_returns_claude_code_client_name(): void
    {
        $this->actingAs(User::factory()->admin()->create());

        $this->getJson('/api/oauth/authorization?'.$this->queryString([
            'client_id' => (string) config('mcp_oauth.clients.claudeCode.id'),
        ]))
            ->assertOk()
            ->assertJsonPath('clientId', (string) config('mcp_oauth.clients.claudeCode.id'))
            ->assertJsonPath('clientName', 'Claude Code');
    }

    /** Codex の client id では同意画面に Codex と出る */
    public function test_preview_returns_codex_client_name(): void
    {
        $this->actingAs(User::factory()->admin()->create());

        $this->getJson('/api/oauth/authorization?'.$this->queryString([
            'client_id' => (string) config('mcp_oauth.clients.codex.id'),
            'redirect_uri' => 'http://127.0.0.1:33533/callback',
        ]))
            ->assertOk()
            ->assertJsonPath('clientId', (string) config('mcp_oauth.clients.codex.id'))
            ->assertJsonPath('clientName', 'Codex');
    }

    /** Codex は登録済み 127.0.0.1/callback に対し実行時ポート違いを許す */
    public function test_preview_allows_codex_loopback_port_variation(): void
    {
        $this->actingAs(User::factory()->admin()->create());

        $this->getJson('/api/oauth/authorization?'.$this->queryString([
            'client_id' => (string) config('mcp_oauth.clients.codex.id'),
            'redirect_uri' => 'http://127.0.0.1:44556/callback',
        ]))->assertOk();

        $this->getJson('/api/oauth/authorization?'.$this->queryString([
            'client_id' => (string) config('mcp_oauth.clients.codex.id'),
            'redirect_uri' => 'http://localhost:44556/callback',
        ]))
            ->assertStatus(401)
            ->assertJsonPath('error', 'invalid_client');
    }

    /** Codex が AS 全 scope を theme resource に付けても theme scope だけ残す */
    public function test_preview_keeps_only_theme_scopes_for_theme_resource(): void
    {
        $this->actingAs(User::factory()->admin()->create());

        $this->getJson('/api/oauth/authorization?'.$this->queryString([
            'client_id' => (string) config('mcp_oauth.clients.codex.id'),
            'redirect_uri' => 'http://127.0.0.1:33873/callback',
            'scope' => 'mcp:theme:read mcp:content:read mcp:content:write mcp:content:publish',
            'resource' => PublicSiteUrl::mcpTheme(),
        ]))
            ->assertOk()
            ->assertJsonPath('clientName', 'Codex')
            ->assertJsonPath('resourceKind', 'theme')
            ->assertJsonPath('scopes.0.id', 'mcp:theme:read')
            ->assertJsonCount(1, 'scopes');
    }

    /** Cursor の client に VS Code の戻り先 URL は使えない */
    public function test_preview_rejects_vs_code_redirect_on_cursor_client(): void
    {
        $this->actingAs(User::factory()->admin()->create());

        $this->getJson('/api/oauth/authorization?'.$this->queryString([
            'redirect_uri' => 'https://vscode.dev/redirect',
        ]))
            ->assertStatus(401)
            ->assertJsonPath('error', 'invalid_client');
    }

    /** VS Code の client に Cursor の戻り先 URL は使えない */
    public function test_preview_rejects_cursor_redirect_on_vs_code_client(): void
    {
        $this->actingAs(User::factory()->admin()->create());

        $this->getJson('/api/oauth/authorization?'.$this->queryString([
            'client_id' => (string) config('mcp_oauth.clients.vsCode.id'),
            'redirect_uri' => 'http://localhost:8787/callback',
        ]))
            ->assertStatus(401)
            ->assertJsonPath('error', 'invalid_client');
    }

    /** content publish scope の要求と ability を平常文用フラグで返す */
    public function test_preview_exposes_publish_flags_for_content(): void
    {
        $this->actingAs(User::factory()->admin()->create());

        $this->getJson('/api/oauth/authorization?'.$this->queryString([
            'scope' => 'mcp:content:read mcp:content:write mcp:content:publish',
            'resource' => PublicSiteUrl::mcpContent(),
        ]))
            ->assertOk()
            ->assertJsonPath('resourceKind', 'content')
            ->assertJsonPath('publishRequested', true)
            ->assertJsonPath('userCanPublish', true);
    }

    /** 許可は code／state／iss 付き redirect URI を返す */
    public function test_approve_returns_authorization_code_redirect(): void
    {
        $this->actingAs(User::factory()->admin()->create());
        $authorizationId = $this->previewAuthorizationId();

        $response = $this->postJson('/api/oauth/authorization/approve', [
            'authorizationId' => $authorizationId,
        ])->assertOk();

        $redirectUri = (string) $response->json('redirectUri');
        $this->assertStringStartsWith('http://localhost:8787/callback?', $redirectUri);
        parse_str((string) parse_url($redirectUri, PHP_URL_QUERY), $query);
        $this->assertSame('test-state', $query['state'] ?? null);
        $this->assertSame(config('mcp_oauth.issuer'), $query['iss'] ?? null);
        $this->assertIsString($query['code'] ?? null);
        $this->assertArrayNotHasKey('error', $query);
    }

    /** 拒否は access_denied 付き redirect URI を返す */
    public function test_deny_returns_access_denied_redirect(): void
    {
        $this->actingAs(User::factory()->admin()->create());
        $authorizationId = $this->previewAuthorizationId();

        $response = $this->postJson('/api/oauth/authorization/deny', [
            'authorizationId' => $authorizationId,
        ])->assertOk();

        $redirectUri = (string) $response->json('redirectUri');
        parse_str((string) parse_url($redirectUri, PHP_URL_QUERY), $query);
        $this->assertSame('access_denied', $query['error'] ?? null);
        $this->assertSame('test-state', $query['state'] ?? null);
        $this->assertSame(config('mcp_oauth.issuer'), $query['iss'] ?? null);
        $this->assertArrayNotHasKey('code', $query);
    }

    /** 別利用者の authorizationId では許可できない */
    public function test_approve_rejects_authorization_id_from_another_user(): void
    {
        $this->actingAs(User::factory()->admin()->create());
        $authorizationId = $this->previewAuthorizationId();
        $this->postJson('/api/auth/logout')->assertOk();
        $this->withCredentials()->withCookie(session()->getName(), session()->getId());
        $this->actingAs(User::factory()->admin()->create());
        $this->postJson('/api/oauth/authorization/approve', [
            'authorizationId' => $authorizationId,
        ])
            ->assertStatus(400)
            ->assertJsonPath('error', 'invalid_request');
    }

    /** 改ざん・空の authorizationId は拒否する */
    public function test_approve_rejects_tampered_authorization_id(): void
    {
        $this->actingAs(User::factory()->admin()->create());

        $this->postJson('/api/oauth/authorization/approve', [
            'authorizationId' => 'not-a-valid-payload',
        ])
            ->assertStatus(400)
            ->assertJsonPath('error', 'invalid_request');

        $this->postJson('/api/oauth/authorization/approve', [])
            ->assertStatus(422);
    }

    /** パスワード確認だけでは同意を開始できず、追加認証の最終完了後だけ許可する */
    public function test_consent_requires_completed_two_factor_cookie_authentication(): void
    {
        Setting::query()->updateOrCreate(['key' => 'admin_two_factor_enabled'], ['value' => '1']);
        $admin = User::factory()->admin()->create();
        $secret = 'JBSWY3DPEHPK3PXP';
        AdminTwoFactorCredential::query()->create(['user_id' => $admin->id, 'secret' => $secret, 'confirmed_at' => now()]);
        $this->postJson('/api/admin/login', ['email' => $admin->email, 'password' => 'password'])->assertOk()->assertJsonPath('status', 'challengeRequired');
        $this->withCredentials()->withCookie(session()->getName(), session()->getId());
        $this->getJson('/api/auth/me')->assertJsonPath('user', null)->assertJsonPath('abilities', []);
        $this->getJson('/api/admin/dashboard')->assertUnauthorized();
        $this->getJson('/api/oauth/authorization?'.$this->queryString())->assertUnauthorized();
        foreach (['approve', 'deny'] as $operation) {
            $this->postJson('/api/oauth/authorization/'.$operation, ['authorizationId' => 'unused'])->assertUnauthorized();
        }
        $code = app(AdminTotp::class)->currentCode($secret, now()->getTimestamp());
        $this->postJson('/api/admin/login/challenge/verify', ['code' => $code])->assertOk()->assertJsonPath('status', 'authenticated');
        $this->withCredentials()->withCookie(session()->getName(), session()->getId());
        $this->getJson('/api/oauth/authorization?'.$this->queryString())->assertOk();
        $admin->refresh()->increment('admin_auth_version');
        $this->app['auth']->forgetGuards();
        $this->getJson('/api/oauth/authorization?'.$this->queryString())->assertUnauthorized();
        self::assertSame(0, OAuthGrant::query()->count());
    }

    /** remember 復元などで Cookie があっても追加認証完了証明が無ければ拒否する */
    public function test_cookie_without_two_factor_proof_cannot_access_consent(): void
    {
        Setting::query()->updateOrCreate(['key' => 'admin_two_factor_enabled'], ['value' => '1']);
        $this->actingAs(User::factory()->admin()->create(['admin_session_key' => 'old-key', 'admin_session_auth_context' => 'totp']))->withSession(['admin.session_key' => 'old-key']);
        $this->getJson('/api/oauth/authorization?'.$this->queryString())->assertUnauthorized();
        $this->getJson('/api/auth/me')->assertJsonPath('user', null);
    }

    /** 個人アクセストークンだけで OAuth の同意・許可・拒否は行えない */
    public function test_pat_cannot_access_any_consent_operation(): void
    {
        Sanctum::actingAs(User::factory()->admin()->create());
        $this->getJson('/api/oauth/authorization?'.$this->queryString())->assertForbidden()->assertJsonPath('errorCode', 'cookieAuthRequired');
        foreach (['approve', 'deny'] as $operation) {
            $this->postJson('/api/oauth/authorization/'.$operation, ['authorizationId' => 'unused'])->assertForbidden()->assertJsonPath('errorCode', 'cookieAuthRequired');
        }
    }

    /** 管理 Cookie が併存しても Bearer を付けた同意要求は拒否する */
    public function test_cookie_plus_bearer_is_rejected_and_cookie_writes_require_csrf(): void
    {
        $this->actingAs(User::factory()->admin()->create());
        $this->getJson('/api/oauth/authorization?'.$this->queryString(), ['Authorization' => 'Bearer header.payload.signature'])->assertForbidden();
        $this->app->instance('env', 'local');
        try {
            foreach (['approve', 'deny'] as $operation) {
                $this->postJson('/api/oauth/authorization/'.$operation, ['authorizationId' => 'unused'])->assertStatus(419);
            }
        } finally {
            $this->app->instance('env', 'testing');
        }
    }

    /**
     * プレビューから authorizationId を取る
     */
    private function previewAuthorizationId(): string
    {
        $response = $this->getJson('/api/oauth/authorization?'.$this->queryString())
            ->assertOk();
        $id = $response->json('authorizationId');
        $this->assertIsString($id);

        return $id;
    }

    /**
     * 認可クエリ文字列を返す
     *
     * @param array<string, string|null> $overrides 上書き
     */
    private function queryString(array $overrides = []): string
    {
        $challenge = rtrim(strtr(base64_encode(hash('sha256', self::VERIFIER, true)), '+/', '-_'), '=');
        $query = array_merge([
            'response_type' => 'code',
            'client_id' => (string) config('mcp_oauth.cursorClient.id'),
            'redirect_uri' => 'http://localhost:8787/callback',
            'scope' => 'mcp:theme:read',
            'state' => 'test-state',
            'code_challenge' => $challenge,
            'code_challenge_method' => 'S256',
            'resource' => PublicSiteUrl::mcpTheme(),
        ], $overrides);

        return http_build_query(array_filter(
            $query,
            static fn (?string $value): bool => $value !== null,
        ));
    }

    /** 検証用 RSA 鍵を Passport 設定へ入れる */
    private function configureOAuthKeys(): void
    {
        if (self::$keys === null) {
            $key = openssl_pkey_new([
                'private_key_bits' => 2048,
                'private_key_type' => OPENSSL_KEYTYPE_RSA,
            ]);
            $this->assertInstanceOf(OpenSSLAsymmetricKey::class, $key);
            openssl_pkey_export($key, $privateKey);
            $details = openssl_pkey_get_details($key);
            $this->assertIsArray($details);
            self::$keys = [
                'private' => $privateKey,
                'public' => (string) $details['key'],
            ];
        }

        config([
            'passport.private_key' => self::$keys['private'],
            'passport.public_key' => self::$keys['public'],
        ]);
        Passport::loadKeysFrom(storage_path('oauth-test-keys'));
    }
}
