<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Models\User;
use Database\Seeders\ModuleSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\Support\ModuleZipFactory;
use Tests\Support\SetsEnabledModules;
use Tests\TestCase;

/** GET /api/admin/modules */
final class AdminModulesApiTest extends TestCase
{
    use RefreshDatabase;
    use SetsEnabledModules;

    /** 探索対象の fixture を配置する */
    protected function setUp(): void
    {
        parent::setUp();
        ModuleZipFactory::placeMinimalDirectory('runtime-fixture');
    }

    /** fixture を削除する */
    protected function tearDown(): void
    {
        ModuleZipFactory::removeInstalledDirectory('runtime-fixture');
        parent::tearDown();
    }

    /** 未認証は 401 */
    public function test_modules_list_requires_authentication(): void
    {
        $this->getJson('/api/admin/modules')->assertUnauthorized();
    }

    /** 編集者は 403 */
    public function test_modules_list_forbidden_for_editor(): void
    {
        Sanctum::actingAs(User::factory()->editor()->create());

        $this->getJson('/api/admin/modules')->assertForbidden();
    }

    /** ModuleSeeder 後は内包 i18n 行がない（公開多言語は CMS 基本） */
    public function test_admin_list_has_no_bundled_i18n_row(): void
    {
        $this->seed(ModuleSeeder::class);
        Sanctum::actingAs(User::factory()->admin()->create());

        $response = $this->getJson('/api/admin/modules')->assertOk();

        $keys = array_column($response->json('modules'), 'key');
        self::assertNotContains('i18n', $keys);
    }

    /** modules 表で有効化した runtime-fixture が一覧に含まれる */
    public function test_admin_list_reflects_enabled_module_row(): void
    {
        Sanctum::actingAs(User::factory()->admin()->create());
        $this->setEnabledModules(['runtime-fixture']);

        $this->getJson('/api/admin/modules')
            ->assertOk()
            ->assertJsonFragment([
                'key' => 'runtime-fixture',
                'bundled' => false,
                'installed' => true,
                'enabled' => true,
            ]);
    }
}
