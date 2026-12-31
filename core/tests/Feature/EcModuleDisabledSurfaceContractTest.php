<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Models\User;
use Database\Seeders\DefaultRolesSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\Support\SetsEnabledModules;
use Tests\TestCase;

/**
 * `ec` OFF 時の主要サーフェス横断否定形
 *
 * ルート未登録＝404。散在する単体 OFF テストの穴（settings／products／mail／order-complete 等）を一覧で固定する
 */
final class EcModuleDisabledSurfaceContractTest extends TestCase
{
    use RefreshDatabase;
    use SetsEnabledModules;

    /** {@inheritdoc} */
    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(DefaultRolesSeeder::class);
    }

    /** ec 未 enable では公開 API の主要パスがすべて 404 */
    public function test_public_ec_surfaces_are_404_when_ec_not_enabled(): void
    {
        $paths = [
            '/api/public/ec/products',
            '/api/public/ec/products/any-slug',
            '/api/public/ec/cart',
            '/api/public/ec/checkout',
            '/api/public/ec/order-complete',
            '/api/public/ec/order-complete/documents/receipt',
            '/api/public/ec/receipts/any-token',
            '/api/public/ec/member-account-links',
            '/api/public/ec/member/orders',
            '/api/public/ec/member/orders/ANY-1',
            '/api/public/ec/member/shipping-profile',
        ];

        foreach ($paths as $path) {
            $response = $this->getJson($path);
            $this->assertSame(404, $response->status(), $path);
        }

        $this->postJson('/api/public/ec/cart/lines', ['productId' => 1, 'quantity' => 1])
            ->assertNotFound();
        $this->postJson('/api/public/ec/orders', [])->assertNotFound();
    }

    /** ec 未 enable では管理 API の主要パスがすべて 404 */
    public function test_admin_ec_surfaces_are_404_when_ec_not_enabled(): void
    {
        Sanctum::actingAs(User::factory()->admin()->create());

        $paths = [
            '/api/admin/ec',
            '/api/admin/ec/settings',
            '/api/admin/ec/mail-settings',
            '/api/admin/ec/tax-categories',
            '/api/admin/ec/shipping-zones',
            '/api/admin/ec/products',
            '/api/admin/ec/product-form-options',
            '/api/admin/ec/orders',
            '/api/admin/ec/reports/sales',
            '/api/admin/ec/reports/payments',
        ];

        foreach ($paths as $path) {
            $response = $this->getJson($path);
            $this->assertSame(404, $response->status(), $path);
        }

        $this->putJson('/api/admin/ec/settings', [])->assertNotFound();
        $this->postJson('/api/admin/ec/products', [])->assertNotFound();
        $this->postJson('/api/admin/ec/mail/preview/order_placed', [])->assertNotFound();
    }

    /** public modules 一覧に ec は載らない（有効モジュール無し） */
    public function test_public_modules_omits_ec_when_not_enabled(): void
    {
        $this->getJson('/api/public/modules')
            ->assertOk()
            ->assertExactJson(['modules' => []]);
    }
}
