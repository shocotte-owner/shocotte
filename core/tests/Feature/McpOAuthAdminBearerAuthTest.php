<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Enums\ContentMcpSettingKey;
use App\Models\Article;
use App\Models\Setting;
use App\Models\User;
use Database\Seeders\McpOAuthClientSeeder;
use GuzzleHttp\Psr7\Response;
use GuzzleHttp\Psr7\ServerRequest;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Passport\Bridge\User as PassportUser;
use Laravel\Sanctum\Sanctum;
use League\OAuth2\Server\AuthorizationServer;
use OpenSSLAsymmetricKey;
use Tests\Support\PublicSiteUrl;
use Tests\TestCase;

/**
 * Admin API が content audience の MCP OAuth JWT を認証として受理する契約
 */
final class McpOAuthAdminBearerAuthTest extends TestCase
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

    /** content audience JWT で記事一覧に届く */
    public function test_admin_articles_accepts_content_audience_oauth_jwt(): void
    {
        $accessToken = $this->issueAccessToken(
            'mcp:content:read',
            PublicSiteUrl::mcpContent(),
        );

        $this->getJson('/api/admin/articles', [
            'Authorization' => 'Bearer '.$accessToken,
        ])->assertOk();
    }

    /** write のみでは一覧を読めない */
    public function test_admin_articles_index_requires_read_scope(): void
    {
        $accessToken = $this->issueAccessToken(
            'mcp:content:write',
            PublicSiteUrl::mcpContent(),
        );

        $this->getJson('/api/admin/articles', [
            'Authorization' => 'Bearer '.$accessToken,
        ])->assertForbidden();
    }

    /** write のみでは published 作成できない（Core 直叩き迂回拒否） */
    public function test_admin_articles_store_published_requires_publish_scope(): void
    {
        $accessToken = $this->issueAccessToken(
            'mcp:content:write',
            PublicSiteUrl::mcpContent(),
        );

        $this->postJson('/api/admin/articles', [
            'title' => 'Pub',
            'slug' => 'pub-denied',
            'status' => 'published',
            'visibility' => 'public',
        ], [
            'Authorization' => 'Bearer '.$accessToken,
        ])->assertForbidden();

        $this->assertDatabaseMissing('articles', ['slug' => 'pub-denied']);
    }

    /** write があれば draft 作成できる */
    public function test_admin_articles_store_draft_with_write_scope(): void
    {
        $accessToken = $this->issueAccessToken(
            'mcp:content:write',
            PublicSiteUrl::mcpContent(),
        );

        $this->postJson('/api/admin/articles', [
            'title' => 'Draft',
            'slug' => 'draft-ok',
            'status' => 'draft',
            'visibility' => 'public',
        ], [
            'Authorization' => 'Bearer '.$accessToken,
        ])->assertCreated()
            ->assertJsonPath('slug', 'draft-ok')
            ->assertJsonPath('status', 'draft');
    }

    /** publish があってもサイト公開許可 OFF（既定）では published 作成できない */
    public function test_admin_articles_store_published_denied_when_site_disallows(): void
    {
        $accessToken = $this->issueAccessToken(
            'mcp:content:publish',
            PublicSiteUrl::mcpContent(),
        );

        $this->postJson('/api/admin/articles', [
            'title' => 'Blocked',
            'slug' => 'blocked-publish',
            'status' => 'published',
            'visibility' => 'public',
        ], [
            'Authorization' => 'Bearer '.$accessToken,
        ])->assertForbidden();

        $this->assertDatabaseMissing('articles', ['slug' => 'blocked-publish']);
    }

    /** サイト公開許可 ON かつ publish があれば published 作成できる */
    public function test_admin_articles_store_published_with_publish_scope(): void
    {
        Setting::query()->updateOrCreate(
            ['key' => ContentMcpSettingKey::AllowPublish->value],
            ['value' => '1'],
        );

        $accessToken = $this->issueAccessToken(
            'mcp:content:publish',
            PublicSiteUrl::mcpContent(),
        );

        $this->postJson('/api/admin/articles', [
            'title' => 'Live',
            'slug' => 'live-ok',
            'status' => 'published',
            'visibility' => 'public',
        ], [
            'Authorization' => 'Bearer '.$accessToken,
        ])->assertCreated()
            ->assertJsonPath('status', 'published');
    }

    /** MCP OAuth では記事削除できない */
    public function test_admin_articles_destroy_denied_for_mcp_oauth(): void
    {
        $article = Article::factory()->create(['slug' => 'del-me', 'status' => 'draft']);
        $accessToken = $this->issueAccessToken(
            'mcp:content:write mcp:content:publish',
            PublicSiteUrl::mcpContent(),
        );

        $this->deleteJson('/api/admin/articles/'.$article->id, [], [
            'Authorization' => 'Bearer '.$accessToken,
        ])->assertForbidden();

        $this->assertDatabaseHas('articles', ['slug' => 'del-me']);
    }

    /** write のみでは status 変更できない */
    public function test_admin_articles_status_requires_publish_scope(): void
    {
        $article = Article::factory()->create(['status' => 'draft', 'slug' => 'status-deny']);
        $accessToken = $this->issueAccessToken(
            'mcp:content:write',
            PublicSiteUrl::mcpContent(),
        );

        $this->patchJson('/api/admin/articles/'.$article->id.'/status', [
            'status' => 'published',
        ], [
            'Authorization' => 'Bearer '.$accessToken,
        ])->assertForbidden();

        $article->refresh();
        $this->assertSame('draft', $article->status->value);
    }

    /** write のみでは固定ページを published 作成できない */
    public function test_admin_pages_store_published_requires_publish_scope(): void
    {
        $accessToken = $this->issueAccessToken(
            'mcp:content:write',
            PublicSiteUrl::mcpContent(),
        );

        $this->postJson('/api/admin/pages', [
            'title' => 'Page',
            'slug' => 'page-denied',
            'pageType' => 'normal',
            'status' => 'published',
            'visibility' => 'public',
        ], [
            'Authorization' => 'Bearer '.$accessToken,
        ])->assertForbidden();

        $this->assertDatabaseMissing('pages', ['slug' => 'page-denied']);
    }

    /** Sanctum 管理 UI は MCP scope 無しで published 作成・削除できる */
    public function test_sanctum_admin_skips_mcp_scope_gates(): void
    {
        Sanctum::actingAs(User::factory()->admin()->create());

        $created = $this->postJson('/api/admin/articles', [
            'title' => 'Sanctum',
            'slug' => 'sanctum-ok',
            'status' => 'published',
            'visibility' => 'public',
        ])->assertCreated();

        $id = (int) $created->json('id');

        $this->deleteJson('/api/admin/articles/'.$id)->assertNoContent();
        $this->assertDatabaseMissing('articles', ['slug' => 'sanctum-ok']);
    }

    /** theme audience JWT は Admin を認証できない */
    public function test_admin_articles_rejects_theme_audience_oauth_jwt(): void
    {
        $accessToken = $this->issueAccessToken(
            'mcp:theme:read',
            PublicSiteUrl::mcpTheme(),
        );

        $this->getJson('/api/admin/articles', [
            'Authorization' => 'Bearer '.$accessToken,
        ])->assertUnauthorized();
    }

    /** 失効済み content JWT は Admin を認証できない */
    public function test_admin_articles_rejects_revoked_content_oauth_jwt(): void
    {
        $accessToken = $this->issueAccessToken(
            'mcp:content:read',
            PublicSiteUrl::mcpContent(),
        );
        $this->post('/oauth/revoke', [
            'token' => $accessToken,
            'client_id' => (string) config('mcp_oauth.cursorClient.id'),
        ])->assertOk();

        $this->getJson('/api/admin/articles', [
            'Authorization' => 'Bearer '.$accessToken,
        ])->assertUnauthorized();
    }

    /**
     * 指定 resource／scope の access token を発行する
     *
     * @param string $scope    空白区切り scope
     * @param string $resource Canonical resource
     */
    private function issueAccessToken(string $scope, string $resource): string
    {
        $user = User::factory()->admin()->create();
        $authorization = $this->server()->validateAuthorizationRequest(
            $this->authorizationRequest($scope, $resource),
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
            'resource' => $resource,
        ], ['Accept' => 'application/json'])->assertOk();

        return (string) $tokenResponse->json('access_token');
    }

    /**
     * 認可要求を作成
     *
     * @param string $scope    Scope
     * @param string $resource Canonical resource
     */
    private function authorizationRequest(string $scope, string $resource): ServerRequest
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
                'scope' => $scope,
                'state' => 'test-state',
                'code_challenge' => $challenge,
                'code_challenge_method' => 'S256',
                'resource' => $resource,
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
