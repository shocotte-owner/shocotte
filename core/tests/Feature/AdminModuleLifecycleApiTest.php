<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Models\ActivityLog;
use App\Models\User;
use App\Support\ModuleKey;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\ServiceProvider;
use JsonException;
use Laravel\Sanctum\Sanctum;
use Tests\Support\ModuleZipFactory;
use Tests\TestCase;

/** モジュール enable / disable / uninstall API */
final class AdminModuleLifecycleApiTest extends TestCase
{
    use RefreshDatabase;

    private const string FIXTURE_KEY = 'fixture-mod';

    /**
     * テストで展開したモジュールを片付ける
     */
    protected function tearDown(): void
    {
        ModuleZipFactory::removeInstalledDirectory(self::FIXTURE_KEY);

        $strayManifest = app_path('Modules/module.json');
        if (is_file($strayManifest)) {
            unlink($strayManifest);
        }

        parent::tearDown();
    }

    /** 未 install で enable は 422 */
    public function test_enable_rejects_when_not_installed(): void
    {
        Sanctum::actingAs(User::factory()->admin()->create());

        $this->postJson('/api/admin/modules/'.self::FIXTURE_KEY.'/enable')
            ->assertStatus(422)
            ->assertJsonValidationErrors(['key']);
    }

    /** install 後に enable できる（migrate 無しモジュール）
     *
     * @throws JsonException JSON デコードに失敗した場合 Manifest JSON 生成失敗時
     */
    public function test_install_then_enable_sets_enabled(): void
    {
        $admin = User::factory()->admin()->create();
        Sanctum::actingAs($admin);

        $zipPath = ModuleZipFactory::minimalZip(self::FIXTURE_KEY);
        $upload = UploadedFile::fake()->createWithContent(
            self::FIXTURE_KEY.'.zip',
            file_get_contents($zipPath) ?: '',
        );
        @unlink($zipPath);

        $this->postJson('/api/admin/modules/upload', ['file' => $upload])->assertCreated();
        $this->postJson('/api/admin/modules/'.self::FIXTURE_KEY.'/install')->assertOk();

        $this->postJson('/api/admin/modules/'.self::FIXTURE_KEY.'/enable')
            ->assertOk()
            ->assertJsonPath('module.enabled', true);

        $this->assertDatabaseHas('activity_logs', [
            'user_id' => $admin->id,
            'action' => 'module.enabled',
            'subject_type' => null,
            'subject_id' => null,
        ]);
        $enabledLog = ActivityLog::query()
            ->where('action', 'module.enabled')
            ->where('user_id', $admin->id)
            ->first();
        $this->assertNotNull($enabledLog);
        $this->assertSame(self::FIXTURE_KEY, $enabledLog->context['key'] ?? null);
    }

    /** 有効中は uninstall 拒否
     *
     * @throws JsonException JSON デコードに失敗した場合
     */
    public function test_uninstall_rejects_when_enabled(): void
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
        $this->postJson('/api/admin/modules/'.self::FIXTURE_KEY.'/enable')->assertOk();

        $this->postJson('/api/admin/modules/'.self::FIXTURE_KEY.'/uninstall')
            ->assertStatus(422)
            ->assertJsonValidationErrors(['key']);
    }

    /** uninstall 後に保管 zip から再 install できる
     *
     * @throws JsonException JSON デコードに失敗した場合
     */
    public function test_uninstall_then_reinstall_from_archive(): void
    {
        $admin = User::factory()->admin()->create();
        Sanctum::actingAs($admin);

        $zipPath = ModuleZipFactory::minimalZip(self::FIXTURE_KEY);
        $upload = UploadedFile::fake()->createWithContent(
            self::FIXTURE_KEY.'.zip',
            file_get_contents($zipPath) ?: '',
        );
        @unlink($zipPath);

        $this->postJson('/api/admin/modules/upload', ['file' => $upload])->assertCreated();
        $this->postJson('/api/admin/modules/'.self::FIXTURE_KEY.'/install')->assertOk();
        $this->postJson('/api/admin/modules/'.self::FIXTURE_KEY.'/enable')->assertOk();
        $this->postJson('/api/admin/modules/'.self::FIXTURE_KEY.'/disable')->assertOk();

        $providerPath = app_path('Modules/'.str(self::FIXTURE_KEY)->studly()->toString().'/'.str(self::FIXTURE_KEY)->studly()->toString().'ServiceProvider.php');
        $this->assertFileExists($providerPath);

        $this->postJson('/api/admin/modules/'.self::FIXTURE_KEY.'/uninstall')
            ->assertOk()
            ->assertJsonPath('module.installed', false);

        $this->assertFileDoesNotExist($providerPath);
        $this->assertDatabaseHas('activity_logs', [
            'user_id' => $admin->id,
            'action' => 'module.uninstalled',
            'subject_type' => null,
            'subject_id' => null,
        ]);
        $uninstalledLog = ActivityLog::query()
            ->where('action', 'module.uninstalled')
            ->where('user_id', $admin->id)
            ->first();
        $this->assertNotNull($uninstalledLog);
        $this->assertSame(self::FIXTURE_KEY, $uninstalledLog->context['key'] ?? null);

        $this->postJson('/api/admin/modules/'.self::FIXTURE_KEY.'/install')
            ->assertOk()
            ->assertJsonPath('module.installed', true);

        $this->assertFileExists($providerPath);
        $this->assertTrue(is_subclass_of(ModuleKey::serviceProviderClass(self::FIXTURE_KEY), ServiceProvider::class));
    }
}
