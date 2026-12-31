<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Domain\McpOAuth\Dto\McpAuthorizationRequest;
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
 * RFC 7009 token revocation 契約
 */
final class McpOAuthRevocationTest extends TestCase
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

    /** token / client_id 欠落は invalid_request */
    public function test_revoke_requires_token_and_client_id(): void
    {
        $this->postRevoke([])
            ->assertStatus(400)
            ->assertJsonPath('error', 'invalid_request');

        $this->postRevoke(['token' => 'x'])
            ->assertStatus(400)
            ->assertJsonPath('error', 'invalid_request');

        $this->postRevoke(['client_id' => (string) config('mcp_oauth.cursorClient.id')])
            ->assertStatus(400)
            ->assertJsonPath('error', 'invalid_request');
    }

    /** 未知 client は unauthorized_client */
    public function test_revoke_rejects_unknown_client(): void
    {
        $this->postRevoke([
            'token' => 'not-a-real-token',
            'client_id' => '00000000-0000-0000-0000-000000000000',
        ])->assertStatus(401)->assertJsonPath('error', 'unauthorized_client');
    }

    /** 未知 token は情報を漏らさず 200 */
    public function test_revoke_returns_ok_for_unknown_token(): void
    {
        $this->postRevoke([
            'token' => 'unknown-token-value',
            'client_id' => (string) config('mcp_oauth.cursorClient.id'),
        ])->assertOk()->assertContent('');
    }

    /** Access token 提示で同一 grant を一括失効する */
    public function test_revoke_access_token_revokes_entire_grant(): void
    {
        $tokens = $this->issueThemeTokens();
        $grant = OAuthGrant::query()->sole();

        $this->postRevoke([
            'token' => $tokens['access_token'],
            'client_id' => (string) config('mcp_oauth.cursorClient.id'),
            'token_type_hint' => 'access_token',
        ])->assertOk()->assertContent('');

        $this->assertTrue($grant->fresh()->revoked);
        $this->assertSame(
            0,
            Passport::token()->newQuery()->where('grant_id', $grant->id)->where('revoked', false)->count(),
        );
        $this->assertSame(0, Passport::refreshToken()->newQuery()->where('revoked', false)->count());

        $this->postToken([
            'grant_type' => 'refresh_token',
            'client_id' => (string) config('mcp_oauth.cursorClient.id'),
            'refresh_token' => $tokens['refresh_token'],
            'resource' => PublicSiteUrl::mcpTheme(),
        ])->assertStatus(400)->assertJsonPath('error', 'invalid_grant');
    }

    /** Refresh token 提示でも同一 grant を一括失効する */
    public function test_revoke_refresh_token_revokes_entire_grant(): void
    {
        $tokens = $this->issueThemeTokens();
        $grant = OAuthGrant::query()->sole();

        $this->postRevoke([
            'token' => $tokens['refresh_token'],
            'client_id' => (string) config('mcp_oauth.cursorClient.id'),
            'token_type_hint' => 'refresh_token',
        ])->assertOk()->assertContent('');

        $this->assertTrue($grant->fresh()->revoked);
        $this->assertSame(
            0,
            Passport::token()->newQuery()->where('grant_id', $grant->id)->where('revoked', false)->count(),
        );
    }

    /** 既に失効済みでも 200 を返す */
    public function test_revoke_is_idempotent_for_already_revoked_grant(): void
    {
        $tokens = $this->issueThemeTokens();

        $this->postRevoke([
            'token' => $tokens['access_token'],
            'client_id' => (string) config('mcp_oauth.cursorClient.id'),
        ])->assertOk();

        $this->postRevoke([
            'token' => $tokens['refresh_token'],
            'client_id' => (string) config('mcp_oauth.cursorClient.id'),
        ])->assertOk()->assertContent('');
    }

    /**
     * Revocation endpoint へ form body を送る
     *
     * @param array<string, string> $input Revocation 要求
     */
    private function postRevoke(array $input): TestResponse
    {
        return $this->post('/oauth/revoke', $input, ['Accept' => 'application/json']);
    }

    /**
     * OAuth token endpoint へ form body を送る
     *
     * @param array<string, string> $input Token 要求
     */
    private function postToken(array $input): TestResponse
    {
        return $this->post('/oauth/token', $input, ['Accept' => 'application/json']);
    }

    /**
     * テーマ resource の access／refresh token を発行
     *
     * @return array{access_token: string, refresh_token: string}
     */
    private function issueThemeTokens(): array
    {
        $user = User::factory()->create();
        $authorization = $this->app->make(AuthorizationServer::class)
            ->validateAuthorizationRequest($this->authorizationRequest());
        $this->assertInstanceOf(McpAuthorizationRequest::class, $authorization);
        $authorization->setUser(new PassportUser((string) $user->getKey()));
        $authorization->setAuthorizationApproved(true);

        $response = $this->app->make(AuthorizationServer::class)
            ->completeAuthorizationRequest($authorization, new Response);
        parse_str((string) parse_url($response->getHeaderLine('Location'), PHP_URL_QUERY), $query);
        $this->assertIsString($query['code'] ?? null);

        $tokenResponse = $this->postToken([
            'grant_type' => 'authorization_code',
            'client_id' => (string) config('mcp_oauth.cursorClient.id'),
            'redirect_uri' => 'http://localhost:8787/callback',
            'code' => $query['code'],
            'code_verifier' => self::VERIFIER,
            'resource' => PublicSiteUrl::mcpTheme(),
        ])->assertOk();

        return [
            'access_token' => (string) $tokenResponse->json('access_token'),
            'refresh_token' => (string) $tokenResponse->json('refresh_token'),
        ];
    }

    /**
     * 認可要求を作成
     */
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
}
