<?php

declare(strict_types=1);

namespace Tests\Feature;

use Tests\TestCase;

/**
 * GET /api/admin/base-path
 */
final class AdminBasePathApiTest extends TestCase
{
    /** 既定設定では path=admin を返す */
    public function test_returns_default_admin_path(): void
    {
        config(['shocotte.admin_path' => 'admin']);

        $this->getJson('/api/admin/base-path')
            ->assertOk()
            ->assertExactJson(['path' => 'admin']);
    }

    /** config のカスタム path をそのまま返す */
    public function test_returns_custom_path_from_config(): void
    {
        config(['shocotte.admin_path' => 'secret-panel']);

        $this->getJson('/api/admin/base-path')
            ->assertOk()
            ->assertExactJson(['path' => 'secret-panel']);
    }

    /** 予約 path は解決後の admin を返す */
    public function test_reserved_path_falls_back_in_response(): void
    {
        config(['shocotte.admin_path' => 'api']);

        $this->getJson('/api/admin/base-path')
            ->assertOk()
            ->assertExactJson(['path' => 'admin']);
    }
}
