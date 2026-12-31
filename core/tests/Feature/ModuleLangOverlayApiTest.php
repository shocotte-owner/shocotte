<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Domain\Locale\Services\AdminLocaleApplicationService;
use App\Domain\Module\Services\ModuleLangOverlayService;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Lang;
use JsonException;
use Laravel\Sanctum\Sanctum;
use Tests\Support\ModuleZipFactory;
use Tests\TestCase;

/** モジュール翻訳オーバーレイの install / uninstall / admin マージ */
final class ModuleLangOverlayApiTest extends TestCase
{
    use RefreshDatabase;

    private const string FIXTURE_KEY = 'lang-overlay-mod';

    private const string MARKER = 'e2e-lang-overlay-marker';

    /**
     * 展開とオーバーレイを片付ける
     */
    protected function tearDown(): void
    {
        app(ModuleLangOverlayService::class)->retract(self::FIXTURE_KEY);
        ModuleZipFactory::removeInstalledDirectory(self::FIXTURE_KEY);
        app(ModuleLangOverlayService::class)->syncFromInstalledModules();

        parent::tearDown();
    }

    /** 本体 admin.php に rbac 固有キーを置かない */
    public function test_core_admin_lang_does_not_define_rbac_keys(): void
    {
        $ja = require lang_path('ja/admin.php');
        $this->assertIsArray($ja);
        $this->assertArrayNotHasKey('rbac', $ja['ui']['nav'] ?? []);
        $this->assertArrayNotHasKey('rbac', $ja['ui']['pageMeta'] ?? []);
        $this->assertArrayNotHasKey('rbac', $ja['ui'] ?? []);
        $this->assertArrayNotHasKey('roleUpdated', $ja['ui']['flash'] ?? []);
        $this->assertArrayNotHasKey('roleCreated', $ja['ui']['flash'] ?? []);
    }

    /** install で翻訳置き場へ展開し admin に載る。uninstall で消える
     *
     * @throws JsonException Manifest JSON 生成失敗時
     */
    public function test_install_publishes_lang_overlay_and_uninstall_retracts(): void
    {
        Sanctum::actingAs(User::factory()->admin()->create());

        $zipPath = ModuleZipFactory::zipWithAdminLang(self::FIXTURE_KEY, [
            'ja' => [
                'ui' => [
                    'nav' => [
                        'langOverlayMod' => self::MARKER,
                    ],
                ],
            ],
        ]);
        $upload = UploadedFile::fake()->createWithContent(
            self::FIXTURE_KEY.'.zip',
            file_get_contents($zipPath) ?: '',
        );
        @unlink($zipPath);

        $this->postJson('/api/admin/modules/upload', ['file' => $upload])->assertCreated();
        $this->postJson('/api/admin/modules/'.self::FIXTURE_KEY.'/install')->assertOk();

        $overlayPath = lang_path('ja/module-overlays/'.self::FIXTURE_KEY.'.php');
        $this->assertFileExists($overlayPath);

        app(AdminLocaleApplicationService::class)->apply('ja');
        $this->assertSame(self::MARKER, Lang::get('admin.ui.nav.langOverlayMod'));

        $this->postJson('/api/admin/modules/'.self::FIXTURE_KEY.'/uninstall')->assertOk();
        $this->assertFileDoesNotExist($overlayPath);
    }
}
