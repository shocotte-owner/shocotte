<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Domain\Locale\Services\AdminLocaleApplicationService;
use App\Domain\Module\Services\ModuleLangOverlayService;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Lang;
use Tests\TestCase;

/** ModuleLangOverlayService の展開・マージ */
final class ModuleLangOverlayServiceTest extends TestCase
{
    private const string KEY = 'overlay-unit';

    /**
     * テスト用ディレクトリとオーバーレイを片付ける
     */
    protected function tearDown(): void
    {
        app(ModuleLangOverlayService::class)->retract(self::KEY);
        $moduleDir = app_path('Modules/OverlayUnit');
        if (is_dir($moduleDir)) {
            File::deleteDirectory($moduleDir);
        }

        parent::tearDown();
    }

    /** publish 後に merge で載り、retract 後は載らない */
    public function test_publish_merge_and_retract(): void
    {
        $moduleLang = app_path('Modules/OverlayUnit/lang/ja');
        File::ensureDirectoryExists($moduleLang);
        File::put(
            $moduleLang.'/admin.php',
            "<?php\n\nreturn ['ui' => ['nav' => ['overlayUnit' => 'unit-marker']]];\n",
        );

        // InstalledModuleDiscovery は Provider 必須のため、最小 Provider を置く
        File::put(
            app_path('Modules/OverlayUnit/OverlayUnitServiceProvider.php'),
            <<<'PHP'
<?php

declare(strict_types=1);

namespace App\Modules\OverlayUnit;

use Illuminate\Support\ServiceProvider;

class OverlayUnitServiceProvider extends ServiceProvider
{
    public function register(): void {}

    public function boot(): void {}
}
PHP
        );

        $service = app(ModuleLangOverlayService::class);
        $service->publishFromModule(self::KEY);
        $service->publishFromModule(self::KEY);

        $this->assertFileExists(lang_path('ja/module-overlays/'.self::KEY.'.php'));

        Lang::setLoaded([]);
        app(AdminLocaleApplicationService::class)->apply('ja');
        $this->assertSame('unit-marker', Lang::get('admin.ui.nav.overlayUnit'));

        $service->retract(self::KEY);
        $this->assertFileDoesNotExist(lang_path('ja/module-overlays/'.self::KEY.'.php'));

        Lang::setLoaded([]);
        app(AdminLocaleApplicationService::class)->apply('ja');
        $this->assertSame('admin.ui.nav.overlayUnit', Lang::get('admin.ui.nav.overlayUnit'));
    }
}
