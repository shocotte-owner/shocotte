<?php

declare(strict_types=1);

namespace Tests\Feature;

use Database\Seeders\McpOAuthClientSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Schema;
use Laravel\Passport\Client;
use Laravel\Passport\Passport;
use Tests\TestCase;

/**
 * MCP OAuth 基盤のスキーマと route 境界
 */
final class McpOAuthFoundationTest extends TestCase
{
    use RefreshDatabase;

    /** Authorization Code と refresh に必要なテーブルだけを作成する */
    public function test_oauth_schema_excludes_unused_device_grant(): void
    {
        $this->assertTrue(Schema::hasTable('oauth_auth_codes'));
        $this->assertTrue(Schema::hasTable('oauth_access_tokens'));
        $this->assertTrue(Schema::hasTable('oauth_refresh_tokens'));
        $this->assertTrue(Schema::hasTable('oauth_clients'));
        $this->assertTrue(Schema::hasColumn('oauth_clients', 'scopes'));
        $this->assertTrue(Schema::hasColumn('oauth_access_tokens', 'resource'));
        $this->assertTrue(Schema::hasTable('oauth_grants'));
        $this->assertTrue(Schema::hasColumn('oauth_access_tokens', 'grant_id'));
        $this->assertFalse(Schema::hasTable('oauth_device_codes'));
    }

    /** 同意画面と匿名 client registration を Passport から公開しない */
    public function test_generic_passport_routes_are_not_exposed(): void
    {
        $this->getJson('/oauth/authorize')->assertNotFound();
        $this->postJson('/oauth/register')->assertNotFound();
    }

    /** RFC 8414 metadata は許可する grant と S256 だけを公開する */
    public function test_authorization_server_metadata_exposes_only_mcp_oauth_contract(): void
    {
        $response = $this->getJson('/.well-known/oauth-authorization-server');

        $response->assertOk()->assertExactJson([
            'issuer' => config('mcp_oauth.issuer'),
            'authorization_endpoint' => config('mcp_oauth.authorizationEndpoint'),
            'token_endpoint' => config('mcp_oauth.tokenEndpoint'),
            'revocation_endpoint' => config('mcp_oauth.revocationEndpoint'),
            'response_types_supported' => ['code'],
            'grant_types_supported' => ['authorization_code', 'refresh_token'],
            'token_endpoint_auth_methods_supported' => ['none'],
            'revocation_endpoint_auth_methods_supported' => ['none'],
            'scopes_supported' => array_keys(config('mcp_oauth.scopes')),
            'code_challenge_methods_supported' => ['S256'],
            'resource_indicators_supported' => true,
            'authorization_response_iss_parameter_supported' => true,
        ]);

        $response->assertJsonMissing(['registration_endpoint']);
        $response->assertJsonMissing(['code_challenge_methods_supported' => ['plain']]);
    }

    /** 掲載クライアントは secret と未使用 grant を持たず、再投入しても増えない */
    public function test_listed_public_clients_are_seeded_idempotently(): void
    {
        $this->seed(McpOAuthClientSeeder::class);
        $this->seed(McpOAuthClientSeeder::class);

        /** @var array<string, array{
         *     id: string,
         *     name: string,
         *     redirectUris: list<string>,
         *     grantTypes: list<string>
         * }> $clients
         */
        $clients = config('mcp_oauth.clients');
        $this->assertSame(['cursor', 'claudeCode', 'codex', 'vsCode'], array_keys($clients));
        $this->assertSame(count($clients), Passport::client()->newQuery()->count());
        $this->assertSame(
            $clients['cursor']['id'],
            (string) config('mcp_oauth.cursorClient.id'),
        );

        $ids = [];
        foreach ($clients as $client) {
            $ids[] = $client['id'];
            /** @var Client $saved */
            $saved = Passport::client()->newQuery()->findOrFail($client['id']);

            $this->assertSame(1, Passport::client()->newQuery()->whereKey($client['id'])->count());
            $this->assertSame($client['name'], $saved->name);
            $this->assertNull($saved->getRawOriginal('secret'));
            $this->assertFalse($saved->confidential());
            $this->assertFalse($saved->revoked);
            $this->assertSame($client['redirectUris'], $saved->redirect_uris);
            $this->assertSame(['authorization_code', 'refresh_token'], $saved->grant_types);
            $this->assertSame(array_keys(config('mcp_oauth.scopes')), $saved->scopes);
        }

        $this->assertSame(count($ids), count(array_unique($ids)));
        $this->assertNotContains(
            'https://vscode.dev/redirect',
            $clients['cursor']['redirectUris'],
        );
        $this->assertNotContains(
            'http://localhost:8787/callback',
            $clients['vsCode']['redirectUris'],
        );
    }
}
