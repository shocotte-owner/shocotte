<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Domain\Module\Services\InstalledModuleDiscovery;
use App\Domain\Module\Services\ModuleEnabledReadService;
use App\Domain\Module\Services\ModuleRuntimeResolver;
use App\Models\Module;
use App\Support\Modules;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\Support\ModuleZipFactory;
use Tests\Support\SetsEnabledModules;
use Tests\TestCase;

/** モジュールランタイム解決 */
class ModuleRuntimeResolverTest extends TestCase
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

    /** インストール済みキー列挙に runtime-fixture が含まれる */
    public function test_installed_discovery_lists_fixture(): void
    {
        $keys = app(InstalledModuleDiscovery::class)->listKeys();

        $this->assertContains('runtime-fixture', $keys);
    }

    /** DB 未設定では有効モジュールは空 */
    public function test_empty_db_yields_no_enabled_modules(): void
    {
        $this->assertSame([], app(ModuleRuntimeResolver::class)->enabledModuleKeys());
        $this->assertSame([], app(Modules::class)->all());
    }

    /** DB の enabled は installed と積集合する */
    public function test_db_enabled_intersects_installed(): void
    {
        $this->setEnabledModules(['runtime-fixture', 'nonexistent-module']);

        $this->assertSame(['runtime-fixture'], app(ModuleRuntimeResolver::class)->enabledModuleKeys());
    }

    /** enabled だけ立てて installed  false ならランタイムでは無効 */
    public function test_enabled_without_installed_is_not_runtime_enabled(): void
    {
        Module::query()->updateOrCreate(
            ['key' => 'runtime-fixture'],
            [
                'bundled' => false,
                'installed' => false,
                'enabled' => true,
            ],
        );

        $this->assertSame([], app(ModuleEnabledReadService::class)->listEnabledKeys());
        $this->assertSame([], app(Modules::class)->all());
    }

    /** 不正キーは filterKeys で落とす */
    public function test_filter_keys_rejects_invalid_and_missing(): void
    {
        $discovery = app(InstalledModuleDiscovery::class);

        $this->assertSame(
            ['runtime-fixture'],
            $discovery->filterKeys(['runtime-fixture', '../runtime-fixture', 'nonexistent-module', 'BadKey']),
        );
    }
}
