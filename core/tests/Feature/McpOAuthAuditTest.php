<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Models\ActivityLog;
use App\Models\OAuthGrant;
use App\Models\User;
use Database\Seeders\McpOAuthClientSeeder;
use GuzzleHttp\Psr7\Response;
use GuzzleHttp\Psr7\ServerRequest;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Testing\TestResponse;
use Laravel\Passport\Bridge\User as PassportUser;
use Laravel\Passport\Passport;
use League\OAuth2\Server\AuthorizationServer;
use OpenSSLAsymmetricKey;
use Tests\Support\PublicSiteUrl;
use Tests\TestCase;

/**
 * MCP OAuth／Tool 監査（activity_logs）契約
 */
final class McpOAuthAuditTest extends TestCase
{
    use RefreshDatabase;

    private const string VERIFIER = 'test-audit-verifier-abcdefghijklmnopqrstuvwxyz-0123456789';

    /** @var array{private: string, public: string}|null */
    private static ?array $keys = null;

    /** OAuth 鍵と Cursor public client を準備 */
    protected function setUp(): void
    {
        parent::setUp();
        $this->configureOAuthKeys();
        $this->seed(McpOAuthClientSeeder::class);
    }

    /** 同意許可は mcp.oauth.approved を残す（token 無し） */
    public function test_approve_writes_oauth_approved_activity_log(): void
    {
        $admin = User::factory()->admin()->create();
        $this->actingAs($admin);

        $preview = $this->getJson('/api/oauth/authorization?'.$this->queryString())
            ->assertOk();
        $authorizationId = $preview->json('authorizationId');
        $this->assertIsString($authorizationId);

        $this->postJson('/api/oauth/authorization/approve', [
            'authorizationId' => $authorizationId,
        ])->assertOk();

        $log = ActivityLog::query()->where('action', 'mcp.oauth.approved')->sole();
        $this->assertSame($admin->id, $log->user_id);
        $context = $log->context;
        $this->assertIsArray($context);
        $this->assertSame((string) config('mcp_oauth.cursorClient.id'), $context['clientId']);
        $this->assertSame('Cursor', $context['clientName']);
        $this->assertSame(PublicSiteUrl::mcpTheme(), $context['resource']);
        $this->assertSame(['mcp:theme:read'], $context['scopes']);
        $this->assertSame('ok', $context['result']);
        $this->assertArrayNotHasKey('token', $context);
        $this->assertArrayNotHasKey('accessToken', $context);
        $this->assertArrayNotHasKey('authorization', $context);
    }

    /** VS Code の同意許可は監査に VS Code と残す */
    public function test_vs_code_approve_writes_vs_code_client_name(): void
    {
        $admin = User::factory()->admin()->create();
        $this->actingAs($admin);

        $preview = $this->getJson('/api/oauth/authorization?'.$this->queryString([
            'client_id' => (string) config('mcp_oauth.clients.vsCode.id'),
            'redirect_uri' => 'http://127.0.0.1:33418/',
        ]))->assertOk();
        $authorizationId = $preview->json('authorizationId');
        $this->assertIsString($authorizationId);

        $this->postJson('/api/oauth/authorization/approve', [
            'authorizationId' => $authorizationId,
        ])->assertOk();

        $log = ActivityLog::query()->where('action', 'mcp.oauth.approved')->sole();
        $this->assertSame((string) config('mcp_oauth.clients.vsCode.id'), $log->context['clientId'] ?? null);
        $this->assertSame('VS Code', $log->context['clientName'] ?? null);
    }

    /** 同意拒否は mcp.oauth.denied を残す */
    public function test_deny_writes_oauth_denied_activity_log(): void
    {
        $admin = User::factory()->admin()->create();
        $this->actingAs($admin);

        $authorizationId = $this->getJson('/api/oauth/authorization?'.$this->queryString())
            ->assertOk()
            ->json('authorizationId');
        $this->assertIsString($authorizationId);

        $this->postJson('/api/oauth/authorization/deny', [
            'authorizationId' => $authorizationId,
        ])->assertOk();

        $log = ActivityLog::query()->where('action', 'mcp.oauth.denied')->sole();
        $this->assertSame($admin->id, $log->user_id);
        $this->assertSame('denied', $log->context['result'] ?? null);
    }

    /** revoke は mcp.oauth.revoked に grantId を残す */
    public function test_revoke_writes_oauth_revoked_activity_log(): void
    {
        $accessToken = $this->issueThemeAccessToken();
        $grant = OAuthGrant::query()->sole();

        $this->post('/oauth/revoke', [
            'token' => $accessToken,
            'client_id' => (string) config('mcp_oauth.cursorClient.id'),
        ])->assertOk();

        $log = ActivityLog::query()->where('action', 'mcp.oauth.revoked')->sole();
        $this->assertSame((int) $grant->user_id, $log->user_id);
        $this->assertSame('Cursor', $log->context['clientName'] ?? null);
        $this->assertSame($grant->id, $log->context['grantId'] ?? null);
        $this->assertSame('ok', $log->context['result'] ?? null);
        $this->assertArrayNotHasKey('token', $log->context ?? []);
    }

    /** 入口監査 API は mcp.entry を残す */
    public function test_http_audit_entry_writes_activity_log(): void
    {
        $token = $this->issueThemeAccessToken();

        $this->postAudit($token, [
            'kind' => 'entry',
            'resource' => PublicSiteUrl::mcpTheme(),
            'result' => 'ok',
        ])->assertNoContent();

        $log = ActivityLog::query()->where('action', 'mcp.entry')->sole();
        $access = Passport::token()->newQuery()->sole();
        $this->assertSame((int) $access->user_id, $log->user_id);
        $this->assertSame('Cursor', $log->context['clientName'] ?? null);
        $this->assertSame((string) $access->grant_id, $log->context['grantId'] ?? null);
        $this->assertSame('ok', $log->context['result'] ?? null);
        $this->assertArrayNotHasKey('toolName', $log->context ?? []);
    }

    /** Tool 監査は toolName／subjectId を残し本文は載せない */
    public function test_http_audit_tool_writes_tool_name_and_subject_id(): void
    {
        $token = $this->issueThemeAccessToken();

        $this->postAudit($token, [
            'kind' => 'tool',
            'resource' => PublicSiteUrl::mcpTheme(),
            'result' => 'ok',
            'toolName' => 'list_registered_themes',
            'subjectId' => 42,
        ])->assertNoContent();

        $log = ActivityLog::query()->where('action', 'mcp.tool')->sole();
        $this->assertSame('list_registered_themes', $log->context['toolName'] ?? null);
        $this->assertSame(42, $log->context['subjectId'] ?? null);
        $this->assertArrayNotHasKey('body', $log->context ?? []);
        $this->assertArrayNotHasKey('html', $log->context ?? []);
        $this->assertArrayNotHasKey('token', $log->context ?? []);
    }

    /** Tool 監査は toolName 必須 */
    public function test_http_audit_tool_requires_tool_name(): void
    {
        $token = $this->issueThemeAccessToken();

        $this->postAudit($token, [
            'kind' => 'tool',
            'resource' => PublicSiteUrl::mcpTheme(),
            'result' => 'ok',
        ])->assertStatus(422)
            ->assertJsonValidationErrors(['toolName']);
    }

    /**
     * 監査 endpoint へ POST する
     *
     * @param string               $accessToken Access token
     * @param array<string, mixed> $payload     Wire 本文
     */
    private function postAudit(string $accessToken, array $payload): TestResponse
    {
        return $this->postJson('/oauth/mcp-audit', $payload, [
            'Authorization' => 'Bearer '.$accessToken,
        ]);
    }

    /**
     * 認可クエリ文字列
     *
     * @param array<string, string> $overrides 上書き
     */
    private function queryString(array $overrides = []): string
    {
        $challenge = rtrim(strtr(
            base64_encode(hash('sha256', self::VERIFIER, true)),
            '+/',
            '-_',
        ), '=');

        return http_build_query(array_merge([
            'response_type' => 'code',
            'client_id' => (string) config('mcp_oauth.cursorClient.id'),
            'redirect_uri' => 'http://localhost:8787/callback',
            'scope' => 'mcp:theme:read',
            'state' => 'audit-state',
            'code_challenge' => $challenge,
            'code_challenge_method' => 'S256',
            'resource' => PublicSiteUrl::mcpTheme(),
        ], $overrides));
    }

    /** テーマ resource の access token を発行する */
    private function issueThemeAccessToken(): string
    {
        $user = User::factory()->admin()->create();
        $authorization = $this->server()->validateAuthorizationRequest(
            $this->authorizationRequest(),
        );
        $authorization->setUser(new PassportUser((string) $user->getKey()));
        $authorization->setAuthorizationApproved(true);
        $response = $this->server()->completeAuthorizationRequest(
            $authorization,
            new Response,
        );
        parse_str((string) parse_url($response->getHeaderLine('Location'), PHP_URL_QUERY), $query);
        $this->assertIsString($query['code'] ?? null);

        $tokenResponse = $this->post('/oauth/token', [
            'grant_type' => 'authorization_code',
            'client_id' => (string) config('mcp_oauth.cursorClient.id'),
            'redirect_uri' => 'http://localhost:8787/callback',
            'code' => $query['code'],
            'code_verifier' => self::VERIFIER,
            'resource' => PublicSiteUrl::mcpTheme(),
        ], ['Accept' => 'application/json'])->assertOk();

        return (string) $tokenResponse->json('access_token');
    }

    /** 認可要求を作成 */
    private function authorizationRequest(): ServerRequest
    {
        $challenge = rtrim(strtr(
            base64_encode(hash('sha256', self::VERIFIER, true)),
            '+/',
            '-_',
        ), '=');

        return (new ServerRequest('GET', '/oauth/authorize'))
            ->withQueryParams([
                'response_type' => 'code',
                'client_id' => (string) config('mcp_oauth.cursorClient.id'),
                'redirect_uri' => 'http://localhost:8787/callback',
                'scope' => 'mcp:theme:read',
                'state' => 'audit-token-state',
                'code_challenge' => $challenge,
                'code_challenge_method' => 'S256',
                'resource' => PublicSiteUrl::mcpTheme(),
            ]);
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
            $exported = openssl_pkey_export($key, $privateKey);
            $this->assertTrue($exported);
            $details = openssl_pkey_get_details($key);
            $this->assertIsArray($details);
            self::$keys = ['private' => $privateKey, 'public' => $details['key']];
        }

        config([
            'passport.private_key' => self::$keys['private'],
            'passport.public_key' => self::$keys['public'],
        ]);
    }

    /** MCP OAuth 認可サーバーを返す */
    private function server(): AuthorizationServer
    {
        return $this->app->make(AuthorizationServer::class);
    }
}
