<?php

declare(strict_types=1);

namespace Tests\Feature;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\Support\ModuleZipFactory;
use Tests\Support\SetsEnabledModules;
use Tests\TestCase;

/** GET /api/public/modules */
class PublicModulesApiTest extends TestCase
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

    /** モジュール無効時は modules は空 */
    public function test_no_enabled_modules_returns_empty_list(): void
    {
        $this->getJson('/api/public/modules')
            ->assertOk()
            ->assertExactJson(['modules' => []]);
    }

    /** DB enabled_modules だけ有効なときはその一覧を返す */
    public function test_db_enabled_modules_are_returned(): void
    {
        $this->setEnabledModules(['runtime-fixture']);

        $this->getJson('/api/public/modules')
            ->assertOk()
            ->assertExactJson(['modules' => ['runtime-fixture']]);
    }
}
