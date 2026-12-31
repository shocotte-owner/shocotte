<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Models\Module;
use App\Models\User;
use App\Support\ModuleKey;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\File;
use Illuminate\Support\ServiceProvider;
use JsonException;
use Laravel\Sanctum\Sanctum;
use RuntimeException;
use Symfony\Component\Process\Process;
use Tests\Support\ModuleZipFactory;
use Tests\TestCase;

/** モジュール zip upload / install API */
final class AdminModuleUploadInstallApiTest extends TestCase
{
    use RefreshDatabase;

    private const string FIXTURE_KEY = 'fixture-mod';

    private const string ROLLBACK_KEY = 'rollback-mod';

    private const string SAVE_FAIL_KEY = 'save-fail-mod';

    /** 同梱テストを導入・探索・実行し、削除後は再導入できる */
    public function test_bundled_tests_follow_install_and_uninstall(): void
    {
        Sanctum::actingAs(User::factory()->admin()->create());
        $this->uploadModuleZip(self::FIXTURE_KEY, ModuleZipFactory::withTests(
            ModuleZipFactory::minimalZip(self::FIXTURE_KEY), self::FIXTURE_KEY,
        ));
        $directory = app_path('Modules/'.ModuleKey::directoryName(self::FIXTURE_KEY).'/Tests');
        $this->assertDirectoryDoesNotExist($directory);
        $this->postJson('/api/admin/modules/'.self::FIXTURE_KEY.'/install')->assertOk();
        $this->assertFileExists($directory.'/Fixtures/sample.json');
        $list = new Process([PHP_BINARY, 'vendor/bin/phpunit', '--list-tests'], base_path());
        $list->mustRun();
        $this->assertStringContainsString('BundledUnitTest::test_bundled', $list->getOutput());
        $this->assertStringContainsString('BundledFeatureTest::test_bundled', $list->getOutput());
        $run = new Process([PHP_BINARY, 'vendor/bin/phpunit', $directory], base_path());
        $run->mustRun();
        $this->assertStringContainsString('OK (2 tests, 2 assertions)', $run->getOutput());
        $this->postJson('/api/admin/modules/'.self::FIXTURE_KEY.'/uninstall')->assertOk();
        $this->assertDirectoryDoesNotExist($directory);
        $list->mustRun();
        $this->assertStringNotContainsString('BundledUnitTest', $list->getOutput());
        $this->postJson('/api/admin/modules/'.self::FIXTURE_KEY.'/install')->assertOk();
        $this->assertFileExists($directory.'/Unit/BundledUnitTest.php');
        $this->assertFileExists($directory.'/Feature/BundledFeatureTest.php');
        $this->assertFileExists($directory.'/Fixtures/sample.json');
    }

    /**
     * テストで展開したモジュールを片付ける
     */
    protected function tearDown(): void
    {
        ModuleZipFactory::removeInstalledDirectory(self::FIXTURE_KEY);
        ModuleZipFactory::removeInstalledDirectory(self::ROLLBACK_KEY);
        ModuleZipFactory::removeInstalledDirectory(self::SAVE_FAIL_KEY);

        $strayManifest = app_path('Modules/module.json');
        if (is_file($strayManifest)) {
            unlink($strayManifest);
        }

        $backupRoot = storage_path('app/module-install-backup');
        if (is_dir($backupRoot)) {
            File::deleteDirectory($backupRoot);
        }

        foreach ([self::ROLLBACK_KEY, self::SAVE_FAIL_KEY, self::FIXTURE_KEY] as $key) {
            $overlay = lang_path('ja/module-overlays/'.$key.'.php');
            if (is_file($overlay)) {
                unlink($overlay);
            }
        }

        Module::flushEventListeners();
        Module::clearBootedModels();

        parent::tearDown();
    }

    /** 未認証 upload は 401 */
    public function test_upload_requires_authentication(): void
    {
        $this->postJson('/api/admin/modules/upload', [
            'file' => UploadedFile::fake()->create('mod.zip', 10, 'application/zip'),
        ])->assertUnauthorized();
    }

    /** manifest 無し zip は 422 */
    public function test_upload_rejects_zip_without_manifest(): void
    {
        Sanctum::actingAs(User::factory()->admin()->create());

        $zipPath = ModuleZipFactory::zipWithoutManifest();
        $upload = UploadedFile::fake()->createWithContent('bad.zip', file_get_contents($zipPath) ?: '');
        @unlink($zipPath);

        $this->postJson('/api/admin/modules/upload', ['file' => $upload])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['file']);
    }

    /** 有効 zip を upload すると archive_path が保存される
     *
     * @throws JsonException Manifest JSON 生成失敗時
     */
    public function test_admin_can_upload_module_archive(): void
    {
        Sanctum::actingAs(User::factory()->admin()->create());

        $zipPath = ModuleZipFactory::minimalZip(self::FIXTURE_KEY, '1.2.3');
        $upload = UploadedFile::fake()->createWithContent(
            self::FIXTURE_KEY.'.zip',
            file_get_contents($zipPath) ?: '',
        );
        @unlink($zipPath);

        $this->postJson('/api/admin/modules/upload', ['file' => $upload])
            ->assertCreated()
            ->assertJsonPath('module.key', self::FIXTURE_KEY)
            ->assertJsonPath('module.version', '1.2.3')
            ->assertJsonPath('module.installed', false)
            ->assertJsonPath('module.enabled', false)
            ->assertJsonPath('module.archivePath', 'modules/'.self::FIXTURE_KEY.'.zip');
    }

    /** install 前は 422 */
    public function test_install_rejects_when_not_uploaded(): void
    {
        Sanctum::actingAs(User::factory()->admin()->create());

        $this->postJson('/api/admin/modules/'.self::FIXTURE_KEY.'/install')
            ->assertStatus(422)
            ->assertJsonValidationErrors(['key']);
    }

    /** upload 後に install で展開し installed=true（enabled は false のまま）
     *
     * @throws JsonException JSON デコードに失敗した場合
     */
    public function test_upload_then_install_extracts_module(): void
    {
        Sanctum::actingAs(User::factory()->admin()->create());

        $zipPath = ModuleZipFactory::minimalZip(self::FIXTURE_KEY);
        $upload = UploadedFile::fake()->createWithContent(
            self::FIXTURE_KEY.'.zip',
            file_get_contents($zipPath) ?: '',
        );
        @unlink($zipPath);

        $this->postJson('/api/admin/modules/upload', ['file' => $upload])->assertCreated();

        $provider = ModuleKey::serviceProviderClass(self::FIXTURE_KEY);
        $providerPath = app_path('Modules/'.str(self::FIXTURE_KEY)->studly()->toString().'/'.str(self::FIXTURE_KEY)->studly()->toString().'ServiceProvider.php');
        $this->assertFileDoesNotExist($providerPath);

        $this->postJson('/api/admin/modules/'.self::FIXTURE_KEY.'/install')
            ->assertOk()
            ->assertJsonPath('module.installed', true)
            ->assertJsonPath('module.enabled', false);

        $this->assertFileExists($providerPath);
        $this->assertTrue(is_subclass_of($provider, ServiceProvider::class));
    }

    /** 二重 install は 422
     *
     * @throws JsonException JSON デコードに失敗した場合
     */
    public function test_install_rejects_when_already_installed(): void
    {
        Sanctum::actingAs(User::factory()->admin()->create());

        $zipPath = ModuleZipFactory::minimalZip(self::FIXTURE_KEY);
        $upload = UploadedFile::fake()->createWithContent(
            self::FIXTURE_KEY.'.zip',
            file_get_contents($zipPath) ?: '',
        );
        @unlink($zipPath);

        $this->postJson('/api/admin/modules/upload', ['file' => $upload])->assertCreated();
        $this->postJson('/api/admin/modules/'.self::FIXTURE_KEY.'/install')->assertOk();

        $this->postJson('/api/admin/modules/'.self::FIXTURE_KEY.'/install')
            ->assertStatus(422)
            ->assertJsonValidationErrors(['key']);
    }

    /**
     * ディスク上に既存モジュールがある状態で install すると置換される（DB は未 installed）
     *
     * @throws JsonException JSON デコードに失敗した場合
     */
    public function test_install_replaces_orphan_existing_directory(): void
    {
        Sanctum::actingAs(User::factory()->admin()->create());

        $directory = ModuleKey::directoryName(self::FIXTURE_KEY);
        $target = app_path('Modules/'.$directory);
        if (! is_dir($target)) {
            mkdir($target, 0777, true);
        }
        file_put_contents($target.'/orphan-marker.txt', 'old');

        $zipPath = ModuleZipFactory::minimalZip(self::FIXTURE_KEY, '9.9.9');
        $upload = UploadedFile::fake()->createWithContent(
            self::FIXTURE_KEY.'.zip',
            file_get_contents($zipPath) ?: '',
        );
        @unlink($zipPath);

        $this->postJson('/api/admin/modules/upload', ['file' => $upload])->assertCreated();
        $this->postJson('/api/admin/modules/'.self::FIXTURE_KEY.'/install')
            ->assertOk()
            ->assertJsonPath('module.installed', true)
            ->assertJsonPath('module.version', '9.9.9');

        $this->assertFileDoesNotExist($target.'/orphan-marker.txt');
        $providerPath = $target.'/'.$directory.'ServiceProvider.php';
        $this->assertFileExists($providerPath);
        $this->assertNoInstallBackups();
    }

    /**
     * Provider 不足で導入が失敗したとき、新しいディレクトリは残さない
     *
     * @throws JsonException Manifest JSON 生成失敗時
     */
    public function test_install_failure_after_extract_removes_new_directory(): void
    {
        Sanctum::actingAs(User::factory()->admin()->create());
        $this->uploadModuleZip(
            self::ROLLBACK_KEY,
            ModuleZipFactory::withTests(ModuleZipFactory::directoryWithoutProvider(self::ROLLBACK_KEY), self::ROLLBACK_KEY),
        );

        $target = app_path('Modules/'.ModuleKey::directoryName(self::ROLLBACK_KEY));

        $this->postJson('/api/admin/modules/'.self::ROLLBACK_KEY.'/install')
            ->assertStatus(422)
            ->assertJsonValidationErrors(['file']);

        $this->assertDirectoryDoesNotExist($target);
        $this->assertFalse((bool) Module::query()->whereKey(self::ROLLBACK_KEY)->value('installed'));
        $this->assertNoInstallBackups();
    }

    /**
     * 展開後の失敗では、置換前のディレクトリを戻し installed は立てない
     *
     * @throws JsonException Manifest JSON 生成失敗時
     */
    public function test_install_failure_after_extract_restores_previous_directory(): void
    {
        Sanctum::actingAs(User::factory()->admin()->create());
        $target = $this->placeOrphanDirectory(self::ROLLBACK_KEY);
        File::ensureDirectoryExists($target.'/Tests/Unit');
        File::put($target.'/Tests/Unit/PreviousTest.php', 'previous-test');
        $this->uploadModuleZip(
            self::ROLLBACK_KEY,
            ModuleZipFactory::withTests(ModuleZipFactory::directoryWithoutProvider(self::ROLLBACK_KEY), self::ROLLBACK_KEY),
        );

        $this->postJson('/api/admin/modules/'.self::ROLLBACK_KEY.'/install')
            ->assertStatus(422)
            ->assertJsonValidationErrors(['file']);

        $this->assertSame('old', file_get_contents($target.'/orphan-marker.txt'));
        $this->assertSame('previous-test', file_get_contents($target.'/Tests/Unit/PreviousTest.php'));
        $this->assertFileDoesNotExist($target.'/Tests/Unit/BundledUnitTest.php');
        $this->assertFileDoesNotExist(
            $target.'/'.ModuleKey::directoryName(self::ROLLBACK_KEY).'ServiceProvider.php',
        );
        $this->assertFalse((bool) Module::query()->whereKey(self::ROLLBACK_KEY)->value('installed'));
        $this->assertNoInstallBackups();
    }

    /**
     * 翻訳配置のあと保存に失敗したとき、旧ディレクトリと翻訳オーバーレイを戻す
     *
     * @throws JsonException Manifest JSON 生成失敗時
     */
    public function test_install_save_failure_restores_directory_and_retracts_overlay(): void
    {
        Sanctum::actingAs(User::factory()->admin()->create());
        $target = $this->placeOrphanDirectory(self::SAVE_FAIL_KEY);
        File::ensureDirectoryExists($target.'/Tests/Unit');
        File::put($target.'/Tests/Unit/PreviousTest.php', 'previous-test');
        $this->uploadModuleZip(
            self::SAVE_FAIL_KEY,
            ModuleZipFactory::withTests(ModuleZipFactory::zipWithAdminLang(self::SAVE_FAIL_KEY, [
                'ja' => [
                    'ui' => [
                        'nav' => [
                            'saveFailMod' => 'should-retract',
                        ],
                    ],
                ],
            ]), self::SAVE_FAIL_KEY),
        );

        Module::saving(function (Module $module): void {
            if ($module->key === self::SAVE_FAIL_KEY && $module->installed) {
                throw new RuntimeException('install save failed');
            }
        });

        $overlayPath = lang_path('ja/module-overlays/'.self::SAVE_FAIL_KEY.'.php');

        $this->postJson('/api/admin/modules/'.self::SAVE_FAIL_KEY.'/install')
            ->assertStatus(500);

        $this->assertSame('old', file_get_contents($target.'/orphan-marker.txt'));
        $this->assertSame('previous-test', file_get_contents($target.'/Tests/Unit/PreviousTest.php'));
        $this->assertFileDoesNotExist($target.'/Tests/Unit/BundledUnitTest.php');
        $this->assertFileDoesNotExist($overlayPath);
        $this->assertFalse((bool) Module::query()->whereKey(self::SAVE_FAIL_KEY)->value('installed'));
        $this->assertNoInstallBackups();
    }

    /**
     * 保管 zip をアップロードする
     *
     * @param string $key     モジュールキー
     * @param string $zipPath Zip 絶対パス
     */
    private function uploadModuleZip(string $key, string $zipPath): void
    {
        $upload = UploadedFile::fake()->createWithContent(
            $key.'.zip',
            file_get_contents($zipPath) ?: '',
        );
        @unlink($zipPath);

        $this->postJson('/api/admin/modules/upload', ['file' => $upload])->assertCreated();
    }

    /**
     * 未導入の既存ディレクトリを置く
     *
     * @param string $key モジュールキー
     */
    private function placeOrphanDirectory(string $key): string
    {
        $target = app_path('Modules/'.ModuleKey::directoryName($key));
        if (! is_dir($target)) {
            mkdir($target, 0777, true);
        }
        file_put_contents($target.'/orphan-marker.txt', 'old');

        return $target;
    }

    /**
     * 導入用の退避ディレクトリが残っていないこと
     */
    private function assertNoInstallBackups(): void
    {
        $backupRoot = storage_path('app/module-install-backup');
        if (! is_dir($backupRoot)) {
            $this->assertDirectoryDoesNotExist($backupRoot);

            return;
        }

        $leftovers = array_values(array_filter(
            scandir($backupRoot) ?: [],
            static fn (string $name): bool => ! in_array($name, ['.', '..'], true),
        ));
        $this->assertSame([], $leftovers);
    }
}
