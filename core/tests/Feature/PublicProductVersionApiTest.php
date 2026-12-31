<?php

declare(strict_types=1);

namespace Tests\Feature;

use Tests\TestCase;

/**
 * GET /api/public/product-version
 */
final class PublicProductVersionApiTest extends TestCase
{
    /** 管理画面に正本ファイルの製品版を返す */
    public function test_returns_canonical_product_version(): void
    {
        $version = trim((string) file_get_contents(base_path('product-version.txt')));

        $this->getJson('/api/public/product-version')
            ->assertOk()
            ->assertExactJson(['version' => $version]);
    }
}
