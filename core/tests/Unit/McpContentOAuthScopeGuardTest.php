<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Domain\McpOAuth\Enums\McpContentScope;
use App\Domain\McpOAuth\Services\McpContentOAuthScopeGuard;
use App\Enums\ContentMcpSettingKey;
use App\Enums\ContentStatus;
use App\Models\Setting;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Request;
use Symfony\Component\HttpKernel\Exception\HttpException;
use Tests\TestCase;

/** {@see McpContentOAuthScopeGuard} */
final class McpContentOAuthScopeGuardTest extends TestCase
{
    use RefreshDatabase;

    private McpContentOAuthScopeGuard $guard;

    /** Guard を用意する */
    protected function setUp(): void
    {
        parent::setUp();
        $this->guard = $this->app->make(McpContentOAuthScopeGuard::class);
    }

    /** Sanctum 相当（MCP 非活性）では scope を見ない */
    public function test_inactive_request_skips_scope_checks(): void
    {
        $request = Request::create('/api/admin/articles', 'POST');

        $this->guard->assertRead($request);
        $this->guard->assertCreate($request, ContentStatus::Published);
        $this->guard->assertNotMcpOAuth($request);

        $this->assertTrue(true);
    }

    /** write のみでは published 作成を拒否する */
    public function test_create_published_requires_publish_scope(): void
    {
        $this->allowPublish(true);
        $request = $this->mcpRequest([McpContentScope::Write->value]);

        try {
            $this->guard->assertCreate($request, ContentStatus::Published);
            $this->fail('Expected HttpException');
        } catch (HttpException $exception) {
            $this->assertSame(403, $exception->getStatusCode());
        }
    }

    /** サイト公開許可 ON かつ publish があれば published 作成を許可する */
    public function test_create_published_allows_publish_scope_when_site_allows(): void
    {
        $this->allowPublish(true);
        $request = $this->mcpRequest([McpContentScope::Publish->value]);

        $this->guard->assertCreate($request, ContentStatus::Published);

        $this->assertTrue(true);
    }

    /** サイト公開許可 OFF なら publish scope があっても拒否する */
    public function test_create_published_denied_when_site_disallows(): void
    {
        $this->allowPublish(false);
        $request = $this->mcpRequest([McpContentScope::Publish->value]);

        try {
            $this->guard->assertCreate($request, ContentStatus::Published);
            $this->fail('Expected HttpException');
        } catch (HttpException $exception) {
            $this->assertSame(403, $exception->getStatusCode());
            $this->assertSame(
                __('admin.errors.content_mcp_publish_disabled'),
                $exception->getMessage(),
            );
        }
    }

    /** MCP OAuth 中は削除を拒否する */
    public function test_assert_not_mcp_oauth_aborts_when_active(): void
    {
        $request = $this->mcpRequest([McpContentScope::Write->value]);

        try {
            $this->guard->assertNotMcpOAuth($request);
            $this->fail('Expected HttpException');
        } catch (HttpException $exception) {
            $this->assertSame(403, $exception->getStatusCode());
        }
    }

    /**
     * サイト公開許可を書き込む
     *
     * @param boolean $allowed 許可するか
     */
    private function allowPublish(bool $allowed): void
    {
        Setting::query()->updateOrCreate(
            ['key' => ContentMcpSettingKey::AllowPublish->value],
            ['value' => $allowed ? '1' : '0'],
        );
    }

    /**
     * MCP OAuth 活性の Request を作る
     *
     * @param  list<string> $scopes Scope 一覧
     */
    private function mcpRequest(array $scopes): Request
    {
        $request = Request::create('/api/admin/articles', 'POST');
        $request->attributes->set(McpContentOAuthScopeGuard::ATTR_ACTIVE, true);
        $request->attributes->set(McpContentOAuthScopeGuard::ATTR_SCOPES, $scopes);

        return $request;
    }
}
