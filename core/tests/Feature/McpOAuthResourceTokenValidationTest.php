<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Enums\RoleSlug;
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
 * MCP resource token 検証 API 契約
 */
final class McpOAuthResourceTokenValidationTest extends TestCase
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

    /** 有効な theme token は期待 resource で active になる */
    public function test_validate_accepts_matching_theme_token(): void
    {
        $accessToken = $this->issueThemeAccessToken();
        $token = Passport::token()->newQuery()->sole();

        $this->postValidate($accessToken, PublicSiteUrl::mcpTheme())
            ->assertOk()
            ->assertJsonPath('active', true)
            ->assertJsonPath('resource', PublicSiteUrl::mcpTheme())
            ->assertJsonPath('scopes.0', 'mcp:theme:read')
            ->assertJsonPath('userId', (string) $token->user_id)
            ->assertJsonPath('clientId', (string) $token->client_id)
            ->assertJsonPath('grantId', (string) $token->grant_id);
    }

    /** 別 resource の audience では 401 */
    public function test_validate_rejects_cross_resource_audience(): void
    {
        $accessToken = $this->issueThemeAccessToken();

        $this->postValidate($accessToken, PublicSiteUrl::mcpContent())
            ->assertUnauthorized()
            ->assertJsonPath('error', 'invalid_token');
    }

    /** Bearer 無しは 401 */
    public function test_validate_rejects_missing_bearer(): void
    {
        $this->postJson('/oauth/resource-token/validate', [
            'resource' => PublicSiteUrl::mcpTheme(),
        ])->assertUnauthorized()->assertJsonPath('error', 'invalid_token');
    }

    /** resource 欠落は 422（FormRequest） */
    public function test_validate_requires_resource(): void
    {
        $this->postJson('/oauth/resource-token/validate', [], [
            'Authorization' => 'Bearer '.$this->issueThemeAccessToken(),
        ])->assertStatus(422);
    }

    /** 未知 resource は 400 */
    public function test_validate_rejects_unknown_resource(): void
    {
        $this->postValidate(
            $this->issueThemeAccessToken(),
            PublicSiteUrl::origin().'/mcp/products',
        )->assertStatus(400)->assertJsonPath('error', 'invalid_request');
    }

    /** 失効済み token は 401 */
    public function test_validate_rejects_revoked_token(): void
    {
        $accessToken = $this->issueThemeAccessToken();
        $token = Passport::token()->newQuery()->sole();
        $token->forceFill(['revoked' => true])->save();

        $this->postValidate($accessToken, PublicSiteUrl::mcpTheme())
            ->assertUnauthorized()
            ->assertJsonPath('error', 'invalid_token');
    }

    /** 会員になった利用者の token は 401 */
    public function test_validate_rejects_when_user_lost_backend_access(): void
    {
        $accessToken = $this->issueThemeAccessToken();
        $token = Passport::token()->newQuery()->sole();
        $user = User::query()->findOrFail($token->user_id);
        $user->forceFill(['role' => RoleSlug::Customer->value])->save();

        $this->postValidate($accessToken, PublicSiteUrl::mcpTheme())
            ->assertUnauthorized()
            ->assertJsonPath('error', 'invalid_token');
    }

    /** 回数制限は access token ごとで、同一 IP の別 token は枠を共有しない */
    public function test_validate_throttle_is_per_access_token_not_shared_by_ip(): void
    {
        config([
            'mcp_oauth.resourceTokenValidate.perTokenPerMinute' => 2,
            'mcp_oauth.resourceTokenValidate.perIpWithoutTokenPerMinute' => 100,
        ]);

        $tokenA = $this->issueThemeAccessToken();
        $tokenB = $this->issueThemeAccessToken();
        $resource = PublicSiteUrl::mcpTheme();

        $this->postValidate($tokenA, $resource)->assertOk();
        $this->postValidate($tokenA, $resource)->assertOk();
        $this->postValidate($tokenA, $resource)->assertStatus(429);

        $this->postValidate($tokenB, $resource)->assertOk();
    }

    /** Bearer 無しの直叩きは送信元 IP ごとに制限する */
    public function test_validate_without_bearer_is_throttled_by_ip(): void
    {
        config([
            'mcp_oauth.resourceTokenValidate.perTokenPerMinute' => 100,
            'mcp_oauth.resourceTokenValidate.perIpWithoutTokenPerMinute' => 2,
        ]);

        $payload = ['resource' => PublicSiteUrl::mcpTheme()];
        $this->postJson('/oauth/resource-token/validate', $payload)
            ->assertUnauthorized();
        $this->postJson('/oauth/resource-token/validate', $payload)
            ->assertUnauthorized();
        $this->postJson('/oauth/resource-token/validate', $payload)
            ->assertStatus(429);
    }

    /**
     * 検証 endpoint へ POST する
     *
     * @param string $accessToken Access token
     * @param string $resource    Canonical resource
     */
    private function postValidate(string $accessToken, string $resource): TestResponse
    {
        return $this->postJson('/oauth/resource-token/validate', [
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
                'state' => 'test-state',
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
