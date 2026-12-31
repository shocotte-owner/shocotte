<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Models\User;
use Database\Seeders\McpOAuthClientSeeder;
use GuzzleHttp\Psr7\Response;
use GuzzleHttp\Psr7\ServerRequest;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Testing\TestResponse;
use Laravel\Passport\Bridge\User as PassportUser;
use League\OAuth2\Server\AuthorizationServer;
use OpenSSLAsymmetricKey;
use Tests\Support\PublicSiteUrl;
use Tests\TestCase;

/**
 * MCP HTTP 入口／Tool 回数消費 API
 */
final class McpOAuthHttpRateConsumeTest extends TestCase
{
    use RefreshDatabase;

    private const string VERIFIER = 'test-rate-verifier-abcdefghijklmnopqrstuvwxyz-0123456789';

    /** @var array{private: string, public: string}|null */
    private static ?array $keys = null;

    /** OAuth 鍵と Cursor public client を準備 */
    protected function setUp(): void
    {
        parent::setUp();
        $this->configureOAuthKeys();
        $this->seed(McpOAuthClientSeeder::class);
    }

    /** 成功時は 204 で枠を消費する */
    public function test_consume_entry_returns_no_content_when_allowed(): void
    {
        $token = $this->issueThemeAccessToken();

        $this->postConsume($token, 'entry', PublicSiteUrl::mcpTheme())
            ->assertNoContent();
    }

    /** 識別子ありは entry 枠を超えると 429 */
    public function test_consume_entry_is_throttled_per_grant(): void
    {
        config([
            'mcp_oauth.mcpHttpRate.perIdentityPerMinute' => 2,
            'mcp_oauth.mcpHttpRate.perIpWithoutTokenPerMinute' => 100,
        ]);

        $token = $this->issueThemeAccessToken();
        $resource = PublicSiteUrl::mcpTheme();

        $this->postConsume($token, 'entry', $resource)->assertNoContent();
        $this->postConsume($token, 'entry', $resource)->assertNoContent();
        $this->postConsume($token, 'entry', $resource)
            ->assertStatus(429)
            ->assertJsonPath('error', 'rate_limited');
    }

    /** entry と tool は別枠 */
    public function test_entry_and_tool_use_separate_buckets(): void
    {
        config([
            'mcp_oauth.mcpHttpRate.perIdentityPerMinute' => 1,
            'mcp_oauth.mcpHttpRate.perIpWithoutTokenPerMinute' => 100,
        ]);

        $token = $this->issueThemeAccessToken();
        $resource = PublicSiteUrl::mcpTheme();

        $this->postConsume($token, 'entry', $resource)->assertNoContent();
        $this->postConsume($token, 'entry', $resource)->assertStatus(429);

        $this->postConsume($token, 'tool', $resource)->assertNoContent();
        $this->postConsume($token, 'tool', $resource)->assertStatus(429);
    }

    /** 別 token（別 grant）は枠を共有しない */
    public function test_consume_does_not_share_bucket_across_grants(): void
    {
        config([
            'mcp_oauth.mcpHttpRate.perIdentityPerMinute' => 1,
            'mcp_oauth.mcpHttpRate.perIpWithoutTokenPerMinute' => 100,
        ]);

        $tokenA = $this->issueThemeAccessToken();
        $tokenB = $this->issueThemeAccessToken();
        $resource = PublicSiteUrl::mcpTheme();

        $this->postConsume($tokenA, 'tool', $resource)->assertNoContent();
        $this->postConsume($tokenA, 'tool', $resource)->assertStatus(429);
        $this->postConsume($tokenB, 'tool', $resource)->assertNoContent();
    }

    /** Bearer 無しは IP 枠のあと 401、超過は 429 */
    public function test_consume_without_bearer_is_throttled_by_ip(): void
    {
        config([
            'mcp_oauth.mcpHttpRate.perIdentityPerMinute' => 100,
            'mcp_oauth.mcpHttpRate.perIpWithoutTokenPerMinute' => 2,
        ]);

        $payload = [
            'kind' => 'entry',
            'resource' => PublicSiteUrl::mcpTheme(),
        ];

        $this->postJson('/oauth/mcp-rate/consume', $payload)
            ->assertUnauthorized()
            ->assertJsonPath('error', 'invalid_token');
        $this->postJson('/oauth/mcp-rate/consume', $payload)
            ->assertUnauthorized();
        $this->postJson('/oauth/mcp-rate/consume', $payload)
            ->assertStatus(429)
            ->assertJsonPath('error', 'rate_limited');
    }

    /** kind 欠落は 422（camel） */
    public function test_consume_requires_kind(): void
    {
        $token = $this->issueThemeAccessToken();

        $this->postJson('/oauth/mcp-rate/consume', [
            'resource' => PublicSiteUrl::mcpTheme(),
        ], [
            'Authorization' => 'Bearer '.$token,
        ])->assertStatus(422)
            ->assertJsonValidationErrors(['kind']);
    }

    /**
     * 消費 endpoint へ POST する
     *
     * @param string $accessToken Access token
     * @param string $kind        Entry または tool
     * @param string $resource    Canonical resource
     */
    private function postConsume(
        string $accessToken,
        string $kind,
        string $resource,
    ): TestResponse {
        return $this->postJson('/oauth/mcp-rate/consume', [
            'kind' => $kind,
            'resource' => $resource,
        ], [
            'Authorization' => 'Bearer '.$accessToken,
        ]);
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
                'state' => 'test-rate-state',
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
