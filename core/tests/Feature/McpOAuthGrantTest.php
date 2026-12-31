<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Domain\McpOAuth\Dto\McpAuthorizationRequest;
use App\Domain\McpOAuth\Services\McpOAuthGrantContext;
use App\Models\OAuthGrant;
use App\Models\User;
use Database\Seeders\McpOAuthClientSeeder;
use GuzzleHttp\Psr7\Response;
use GuzzleHttp\Psr7\ServerRequest;
use Illuminate\Database\Query\Builder;
use Illuminate\Database\Query\Grammars\SQLiteGrammar;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Event;
use Illuminate\Testing\TestResponse;
use Laravel\Passport\Bridge\User as PassportUser;
use Laravel\Passport\Events\RefreshTokenCreated;
use Laravel\Passport\Passport;
use Lcobucci\JWT\Encoding\JoseEncoder;
use Lcobucci\JWT\Token\Parser;
use Lcobucci\JWT\UnencryptedToken;
use League\OAuth2\Server\AuthorizationServer;
use League\OAuth2\Server\Exception\OAuthServerException;
use Mockery;
use OpenSSLAsymmetricKey;
use RuntimeException;
use Tests\Support\PublicSiteUrl;
use Tests\TestCase;

/**
 * MCP OAuth grant・PKCE・resource audience 契約
 */
final class McpOAuthGrantTest extends TestCase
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

    /** Token endpoint は未許可 grant を一つも受け付けない */
    public function test_token_endpoint_rejects_unused_grants(): void
    {
        foreach ([
            'client_credentials',
            'password',
            'implicit',
            'urn:ietf:params:oauth:grant-type:device_code',
        ] as $grantType) {
            $this->postToken([
                'grant_type' => $grantType,
                'client_id' => config('mcp_oauth.cursorClient.id'),
            ])->assertStatus(400)->assertJsonPath('error', 'unsupported_grant_type');
        }
    }

    /** 認可要求は S256 を必須とし plain を拒否する */
    public function test_authorization_request_rejects_plain_pkce(): void
    {
        $this->assertInvalidAuthorizationRequest(
            $this->authorizationRequest(['code_challenge_method' => 'plain']),
            'code_challenge_method',
        );
    }

    /** 認可要求は resource 無しを拒否する */
    public function test_authorization_request_requires_resource(): void
    {
        $this->assertInvalidAuthorizationRequest(
            $this->authorizationRequest(['resource' => null]),
            'resource',
        );
    }

    /** resource をまたぐ scope は当該 resource 分だけ残す */
    public function test_authorization_request_keeps_scopes_for_requested_resource(): void
    {
        $authorization = $this->server()->validateAuthorizationRequest(
            $this->authorizationRequest([
                'scope' => 'mcp:theme:read mcp:content:read',
            ]),
        );
        $this->assertInstanceOf(McpAuthorizationRequest::class, $authorization);
        $this->assertSame(
            ['mcp:theme:read'],
            array_map(
                static fn ($scope): string => $scope->getIdentifier(),
                $authorization->getScopes(),
            ),
        );
        $this->assertSame(PublicSiteUrl::mcpTheme(), $authorization->getResource());
    }

    /** 認可コード交換は resource 一致を必須にし resource audience を発行する */
    public function test_authorization_code_exchange_issues_bounded_resource_token(): void
    {
        $code = $this->approvedAuthorizationCode();

        $this->postToken($this->authorizationCodeTokenInput(
            $code,
            PublicSiteUrl::mcpContent(),
        ))->assertStatus(400)->assertJsonPath('error', 'invalid_grant');

        $missingVerifier = $this->authorizationCodeTokenInput(
            $code,
            PublicSiteUrl::mcpTheme(),
        );
        unset($missingVerifier['code_verifier']);
        $this->postToken($missingVerifier)
            ->assertStatus(400)
            ->assertJsonPath('error', 'invalid_request');

        $wrongVerifier = $this->authorizationCodeTokenInput(
            $code,
            PublicSiteUrl::mcpTheme(),
        );
        $wrongVerifier['code_verifier'] = str_repeat('x', 64);
        $this->postToken($wrongVerifier)
            ->assertStatus(400)
            ->assertJsonPath('error', 'invalid_grant');

        $response = $this->postToken(
            $this->authorizationCodeTokenInput($code, PublicSiteUrl::mcpTheme()),
        )->assertOk();
        $response->assertJsonPath('token_type', 'Bearer');
        $response->assertJsonStructure(['access_token', 'refresh_token', 'expires_in']);
        $this->assertGreaterThanOrEqual(590, (int) $response->json('expires_in'));
        $this->assertLessThanOrEqual(600, (int) $response->json('expires_in'));

        $token = $this->parseAccessToken((string) $response->json('access_token'));
        $this->assertSame(config('mcp_oauth.issuer'), $token->claims()->get('iss'));
        $this->assertSame(
            [PublicSiteUrl::mcpTheme()],
            $token->claims()->get('aud'),
        );
        $this->assertSame(
            config('mcp_oauth.cursorClient.id'),
            $token->claims()->get('client_id'),
        );

        $stored = Passport::token()->newQuery()->findOrFail($token->claims()->get('jti'));
        $this->assertSame(PublicSiteUrl::mcpTheme(), $stored->resource);

        $this->postToken(
            $this->authorizationCodeTokenInput($code, PublicSiteUrl::mcpTheme()),
        )->assertStatus(400)->assertJsonPath('error', 'invalid_grant');
    }

    /** 認可コード交換の拒否では grant を増やさない（成功時だけ 1 件） */
    public function test_failed_authorization_code_exchange_does_not_create_grant(): void
    {
        $code = $this->approvedAuthorizationCode();
        $before = OAuthGrant::query()->count();

        $missingVerifier = $this->authorizationCodeTokenInput(
            $code,
            PublicSiteUrl::mcpTheme(),
        );
        unset($missingVerifier['code_verifier']);
        $this->postToken($missingVerifier)
            ->assertStatus(400)
            ->assertJsonPath('error', 'invalid_request');
        $this->assertSame($before, OAuthGrant::query()->count());
        $this->assertSame(0, Passport::token()->newQuery()->count());

        $wrongVerifier = $this->authorizationCodeTokenInput(
            $code,
            PublicSiteUrl::mcpTheme(),
        );
        $wrongVerifier['code_verifier'] = str_repeat('x', 64);
        $this->postToken($wrongVerifier)
            ->assertStatus(400)
            ->assertJsonPath('error', 'invalid_grant');
        $this->assertSame($before, OAuthGrant::query()->count());
        $this->assertSame(0, Passport::token()->newQuery()->count());

        $this->postToken(
            $this->authorizationCodeTokenInput($code, PublicSiteUrl::mcpTheme()),
        )->assertOk();
        $this->assertSame($before + 1, OAuthGrant::query()->count());
        $this->assertSame(1, Passport::token()->newQuery()->where('revoked', false)->count());

        $this->postToken(
            $this->authorizationCodeTokenInput($code, PublicSiteUrl::mcpTheme()),
        )->assertStatus(400)->assertJsonPath('error', 'invalid_grant');
        $this->assertSame($before + 1, OAuthGrant::query()->count());
        $this->assertSame(1, Passport::token()->newQuery()->where('revoked', false)->count());
    }

    /** Refresh は resource を必須にし、使用済み token を rotation する */
    public function test_refresh_requires_matching_resource_and_rotates_token(): void
    {
        $initial = $this->issueThemeTokens();
        $oldRefresh = Passport::refreshToken()->newQuery()->sole();

        $this->postToken([
            'grant_type' => 'refresh_token',
            'client_id' => config('mcp_oauth.cursorClient.id'),
            'refresh_token' => $initial['refresh_token'],
        ])->assertStatus(400)->assertJsonPath('error', 'invalid_request');

        $this->postToken([
            'grant_type' => 'refresh_token',
            'client_id' => config('mcp_oauth.cursorClient.id'),
            'refresh_token' => $initial['refresh_token'],
            'resource' => PublicSiteUrl::mcpContent(),
        ])->assertStatus(400)->assertJsonPath('error', 'invalid_grant');

        $refreshed = $this->postToken([
            'grant_type' => 'refresh_token',
            'client_id' => config('mcp_oauth.cursorClient.id'),
            'refresh_token' => $initial['refresh_token'],
            'resource' => PublicSiteUrl::mcpTheme(),
        ])->assertOk()->json();

        $this->assertNotSame($initial['refresh_token'], $refreshed['refresh_token']);
        $token = $this->parseAccessToken((string) $refreshed['access_token']);
        $this->assertSame(
            [PublicSiteUrl::mcpTheme()],
            $token->claims()->get('aud'),
        );
        $this->assertTrue($oldRefresh->fresh()->revoked);

        $grant = OAuthGrant::query()->sole();
        $this->assertFalse($grant->revoked);
        $this->assertSame(
            $grant->id,
            Passport::token()->newQuery()->findOrFail($token->claims()->get('jti'))->grant_id,
        );
        $this->assertEqualsWithDelta(
            $grant->expires_at?->getTimestamp(),
            Passport::refreshToken()->newQuery()->where('revoked', false)->sole()->expires_at?->getTimestamp(),
            1,
        );
    }

    /** Refresh の絶対期限は初回 grant から延びない */
    public function test_refresh_rejects_tokens_after_grant_absolute_expiry(): void
    {
        $initial = $this->issueThemeTokens();
        $grant = OAuthGrant::query()->sole();
        $this->travelTo($grant->expires_at->addMinute());

        $this->postToken([
            'grant_type' => 'refresh_token',
            'client_id' => config('mcp_oauth.cursorClient.id'),
            'refresh_token' => $initial['refresh_token'],
            'resource' => PublicSiteUrl::mcpTheme(),
        ])->assertStatus(400)->assertJsonPath('error', 'invalid_grant');
    }

    /** 失効済み refresh の再利用は同一 grant の access／refresh を一括失効する */
    public function test_refresh_reuse_revokes_the_entire_grant_family(): void
    {
        $initial = $this->issueThemeTokens();
        $rotated = $this->postToken([
            'grant_type' => 'refresh_token',
            'client_id' => config('mcp_oauth.cursorClient.id'),
            'refresh_token' => $initial['refresh_token'],
            'resource' => PublicSiteUrl::mcpTheme(),
        ])->assertOk()->json();

        $this->postToken([
            'grant_type' => 'refresh_token',
            'client_id' => config('mcp_oauth.cursorClient.id'),
            'refresh_token' => $initial['refresh_token'],
            'resource' => PublicSiteUrl::mcpTheme(),
        ])->assertStatus(400)->assertJsonPath('error', 'invalid_grant');

        $grant = OAuthGrant::query()->sole();
        $this->assertTrue($grant->fresh()->revoked);
        $this->assertSame(
            0,
            Passport::token()->newQuery()->where('grant_id', $grant->id)->where('revoked', false)->count(),
        );
        $this->assertSame(
            0,
            Passport::refreshToken()->newQuery()->where('revoked', false)->count(),
        );

        $this->postToken([
            'grant_type' => 'refresh_token',
            'client_id' => config('mcp_oauth.cursorClient.id'),
            'refresh_token' => $rotated['refresh_token'],
            'resource' => PublicSiteUrl::mcpTheme(),
        ])->assertStatus(400)->assertJsonPath('error', 'invalid_grant');
    }

    /** Refresh 状態の読取と新 token 保存まで grant のロックを保持する */
    public function test_refresh_reads_revocation_only_after_locking_the_grant(): void
    {
        $initial = $this->issueThemeTokens();
        $connection = (new OAuthGrant)->getConnection();
        $initialLevel = $connection->transactionLevel();
        $grammar = $connection->getQueryGrammar();
        $locked = false;
        $readRefresh = false;
        $savedRefresh = false;
        $probe = Mockery::mock(SQLiteGrammar::class, [$connection])->makePartial();
        $probe->shouldReceive('compileSelect')->andReturnUsing(
            function (Builder $query) use ($grammar, $connection, $initialLevel, &$locked, &$readRefresh): string {
                if ($query->from === 'oauth_grants' && $query->lock === true) {
                    $this->assertSame($initialLevel + 1, $connection->transactionLevel());
                    $locked = true;
                }
                if ($query->from === 'oauth_refresh_tokens') {
                    $this->assertTrue($locked, 'Refresh state was read without locking its grant');
                    $this->assertSame($initialLevel + 1, $connection->transactionLevel());
                    $readRefresh = true;
                }

                return $grammar->compileSelect($query);
            },
        );
        $connection->setQueryGrammar($probe);
        Event::listen(RefreshTokenCreated::class, function () use ($connection, $initialLevel, &$savedRefresh): void {
            $this->assertSame($initialLevel + 1, $connection->transactionLevel());
            $savedRefresh = true;
        });

        try {
            $this->postToken($this->refreshTokenInput($initial['refresh_token']))->assertOk();
            $this->assertTrue($readRefresh);
            $this->assertTrue($savedRefresh);
            $this->assertSame($initialLevel, $connection->transactionLevel());
        } finally {
            $connection->setQueryGrammar($grammar);
        }
    }

    /** 新 refresh の保存後に障害が起きても元 token を失わず再試行できる */
    public function test_refresh_failure_rolls_back_token_rotation_and_clears_context(): void
    {
        $initial = $this->issueThemeTokens();
        $oldAccess = Passport::token()->newQuery()->sole();
        $oldRefresh = Passport::refreshToken()->newQuery()->sole();
        $this->withoutExceptionHandling();
        Event::listen(RefreshTokenCreated::class, static function (): void {
            throw new RuntimeException('Refresh persistence failed');
        });

        try {
            $this->postToken($this->refreshTokenInput($initial['refresh_token']));
            $this->fail('Refresh persistence failure was ignored');
        } catch (RuntimeException $exception) {
            $this->assertSame('Refresh persistence failed', $exception->getMessage());
        } finally {
            Event::forget(RefreshTokenCreated::class);
            $this->withExceptionHandling();
        }

        $this->assertFalse($oldAccess->fresh()->revoked);
        $this->assertFalse($oldRefresh->fresh()->revoked);
        $this->assertSame(1, Passport::token()->newQuery()->count());
        $this->assertSame(1, Passport::refreshToken()->newQuery()->count());
        $this->assertNull($this->app->make(McpOAuthGrantContext::class)->grantId());
        $this->postToken($this->refreshTokenInput($initial['refresh_token']))->assertOk();
    }

    /** 不正な client の再利用要求では正当な grant を失効させない */
    public function test_refresh_reuse_with_wrong_client_does_not_revoke_grant(): void
    {
        $initial = $this->issueThemeTokens();
        $this->postToken($this->refreshTokenInput($initial['refresh_token']))->assertOk();
        $input = $this->refreshTokenInput($initial['refresh_token']);
        $input['client_id'] = 'unknown-client';
        $this->postToken($input)->assertStatus(401)->assertJsonPath('error', 'invalid_client');
        $this->assertFalse(OAuthGrant::query()->sole()->revoked);
        $this->assertSame(1, Passport::refreshToken()->newQuery()->where('revoked', false)->count());
    }

    /**
     * Refresh token 交換の入力を返す
     *
     * @param string $refreshToken Refresh token
     * @return array<string, string>
     */
    private function refreshTokenInput(string $refreshToken): array
    {
        return [
            'grant_type' => 'refresh_token',
            'client_id' => (string) config('mcp_oauth.cursorClient.id'),
            'refresh_token' => $refreshToken,
            'resource' => PublicSiteUrl::mcpTheme(),
        ];
    }

    /**
     * 認可要求を作成
     *
     * @param array<string, string|null> $overrides Query 上書き
     */
    private function authorizationRequest(array $overrides = []): ServerRequest
    {
        $challenge = rtrim(strtr(
            base64_encode(hash('sha256', self::VERIFIER, true)),
            '+/',
            '-_',
        ), '=');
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

        return (new ServerRequest('GET', '/oauth/authorize'))
            ->withQueryParams(array_filter(
                $query,
                static fn (?string $value): bool => $value !== null,
            ));
    }

    /** 認可済みコードを発行 */
    private function approvedAuthorizationCode(): string
    {
        $user = User::factory()->create();
        $authorization = $this->server()->validateAuthorizationRequest(
            $this->authorizationRequest(),
        );
        $this->assertInstanceOf(McpAuthorizationRequest::class, $authorization);
        $authorization->setUser(new PassportUser((string) $user->getKey()));
        $authorization->setAuthorizationApproved(true);

        $response = $this->server()->completeAuthorizationRequest($authorization, new Response);
        parse_str((string) parse_url($response->getHeaderLine('Location'), PHP_URL_QUERY), $query);

        $this->assertSame('test-state', $query['state'] ?? null);
        $this->assertSame(config('mcp_oauth.issuer'), $query['iss'] ?? null);
        $this->assertIsString($query['code'] ?? null);

        return $query['code'];
    }

    /**
     * 認可コード交換の入力を返す
     *
     * @param string $code     認可コード
     * @param string $resource Canonical resource
     * @return array<string, string>
     */
    private function authorizationCodeTokenInput(string $code, string $resource): array
    {
        return [
            'grant_type' => 'authorization_code',
            'client_id' => (string) config('mcp_oauth.cursorClient.id'),
            'redirect_uri' => 'http://localhost:8787/callback',
            'code' => $code,
            'code_verifier' => self::VERIFIER,
            'resource' => $resource,
        ];
    }

    /**
     * テーマ resource の access／refresh token を発行
     *
     * @return array{access_token: string, refresh_token: string}
     */
    private function issueThemeTokens(): array
    {
        $response = $this->postToken(
            $this->authorizationCodeTokenInput(
                $this->approvedAuthorizationCode(),
                PublicSiteUrl::mcpTheme(),
            ),
        )->assertOk();

        return [
            'access_token' => (string) $response->json('access_token'),
            'refresh_token' => (string) $response->json('refresh_token'),
        ];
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
     * Access token JWT を読み取る
     *
     * @param string $accessToken Access token JWT
     */
    private function parseAccessToken(string $accessToken): UnencryptedToken
    {
        $token = (new Parser(new JoseEncoder))->parse($accessToken);
        if (! $token instanceof UnencryptedToken) {
            $this->fail('Access token must be an unsecured-claims JWT');
        }

        return $token;
    }

    /**
     * 認可要求が指定パラメータの invalid_request になることを確認する
     *
     * @param ServerRequest $request   認可要求
     * @param string        $parameter エラー対象パラメータ
     */
    private function assertInvalidAuthorizationRequest(
        ServerRequest $request,
        string $parameter,
    ): void {
        try {
            $this->server()->validateAuthorizationRequest($request);
            $this->fail('Invalid authorization request was accepted');
        } catch (OAuthServerException $exception) {
            $this->assertSame('invalid_request', $exception->getErrorType());
            $this->assertStringContainsString($parameter, (string) $exception->getHint());
        }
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
