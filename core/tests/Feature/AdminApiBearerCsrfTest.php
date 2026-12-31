<?php

declare(strict_types=1);

namespace Tests\Feature;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Testing\TestResponse;
use Tests\Support\PublicSiteUrl;
use Tests\TestCase;

/**
 * 管理 API の Cookie CSRF と OAuth Bearer の分離
 *
 * PHPUnit は CSRF 検証をスキップするため、このクラスの各ケースだけ
 * env を testing 以外にして CSRF 検証を実際に通す
 */
final class AdminApiBearerCsrfTest extends TestCase
{
    use RefreshDatabase;

    /** Bearer の管理 API 書き込みは stateful Origin があっても CSRF で拒否しない */
    public function test_bearer_admin_post_is_not_rejected_for_missing_csrf(): void
    {
        $this->withCsrfEnforced(fn (): TestResponse => $this->postJson('/api/admin/pages', [
            'title' => 'Workshop notes',
        ], [
            'Authorization' => 'Bearer opaque-mcp-token',
            'Origin' => PublicSiteUrl::origin(),
        ]))->assertUnauthorized();
    }

    /** Cookie 扱いの管理 API 書き込みは CSRF 無しなら拒否する */
    public function test_cookie_admin_post_without_csrf_is_rejected(): void
    {
        $this->withCsrfEnforced(fn (): TestResponse => $this->postJson('/api/admin/pages', [
            'title' => 'Workshop notes',
        ], [
            'Origin' => PublicSiteUrl::origin(),
        ]))->assertStatus(419);
    }

    /**
     * CSRF 検証が動く env で HTTP 呼び出しを実行する
     *
     * @param callable(): TestResponse $callback HTTP 呼び出し
     */
    private function withCsrfEnforced(callable $callback): TestResponse
    {
        $this->app->instance('env', 'local');

        try {
            return $callback();
        } finally {
            $this->app->instance('env', 'testing');
        }
    }
}
