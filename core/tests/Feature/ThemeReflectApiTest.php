<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Domain\Setting\Services\SettingWriteService;
use App\Domain\ThemeBuild\Enums\ThemeReflectTrigger;
use App\Domain\ThemeBuild\Services\ThemeReflectStateService;
use App\Models\User;
use App\Support\LocalDirectory;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

/** テーマ反映状態 API */
final class ThemeReflectApiTest extends TestCase
{
    use RefreshDatabase;

    /** 各テスト前に反映状態を掃除する */
    protected function setUp(): void
    {
        parent::setUp();
        $this->resetThemeReflectStorage();
    }

    /** 管理者ユーザーを 1 件作成する */
    private function admin(): User
    {
        return User::factory()->admin()->create();
    }

    /** 未認証は 401 */
    public function test_theme_reflect_requires_authentication(): void
    {
        $this->getJson('/api/admin/settings/theme-reflect')->assertUnauthorized();
    }

    /** 編集者は 403 */
    public function test_theme_reflect_forbidden_for_editor(): void
    {
        Sanctum::actingAs(User::factory()->editor()->create());

        $this->getJson('/api/admin/settings/theme-reflect')->assertForbidden();
    }

    /** 初期状態は idle */
    public function test_admin_can_read_idle_theme_reflect_status(): void
    {
        $this->configureReflectTesting();

        Sanctum::actingAs($this->admin());

        $this->getJson('/api/admin/settings/theme-reflect')
            ->assertOk()
            ->assertJsonPath('phase', 'idle');
    }

    /** 手動反映は同期完了後 success を返す */
    public function test_manual_theme_build_starts_reflect_and_completes(): void
    {
        $webPath = $this->configureReflectTesting();

        Sanctum::actingAs($this->admin());

        $this->postJson('/api/admin/settings/theme-build')
            ->assertStatus(202)
            ->assertJsonPath('phase', 'success');

        $this->getJson('/api/admin/settings/theme-reflect')
            ->assertJsonPath('phase', 'success');

        LocalDirectory::removeRecursively($webPath);
    }

    /** 反映は今の TOP HTML を cms-live-top-source.ts に書き、契約ファイルは作らない */
    public function test_theme_reflect_writes_top_html_classes_into_css_source(): void
    {
        $webPath = $this->configureReflectTesting();
        mkdir($webPath.'/src/themes/corp', 0775, true);
        file_put_contents(
            $webPath.'/src/themes/corp/cms-html-source.ts',
            "export const cmsHtmlSource = `<div class=\"lg:col-span-9\"></div>`;\n",
        );
        (new SettingWriteService)->ensureRegisteredKeysExist();
        (new SettingWriteService)->saveValues([
            'active_theme' => 'corp',
            'top_sections' => json_encode([
                [
                    'id' => 'html-1',
                    'type' => 'html',
                    'bodyHtml' => '<section class="-mt-8 shadow-xl from-slate-900">hero</section>',
                ],
            ], JSON_THROW_ON_ERROR),
        ]);

        Sanctum::actingAs($this->admin());

        $this->postJson('/api/admin/settings/theme-build')
            ->assertStatus(202)
            ->assertJsonPath('phase', 'success');

        $contract = file_get_contents($webPath.'/src/themes/corp/cms-html-source.ts');
        self::assertSame(
            "export const cmsHtmlSource = `<div class=\"lg:col-span-9\"></div>`;\n",
            $contract,
        );
        $source = file_get_contents($webPath.'/src/themes/corp/cms-live-top-source.ts');
        self::assertIsString($source);
        self::assertStringContainsString('from-slate-900', $source);
        self::assertStringContainsString('-mt-8', $source);
        self::assertStringContainsString('shadow-xl', $source);
        self::assertStringContainsString('class="-mt-8 shadow-xl', $source);
        self::assertStringNotContainsString('class=\\"', $source);
        self::assertStringNotContainsString('lg:col-span-9', $source);

        LocalDirectory::removeRecursively($webPath);
    }

    /** 応答後反映（既定）でもリクエスト終了時に完了する */
    public function test_deferred_theme_reflect_completes_after_request(): void
    {
        $webPath = $this->configureReflectTesting();
        config(['shocotte.theme.reflect_sync' => false]);

        Sanctum::actingAs($this->admin());

        $this->postJson('/api/admin/settings/theme-build')
            ->assertStatus(202)
            ->assertJsonPath('phase', 'running');

        $this->getJson('/api/admin/settings/theme-reflect')
            ->assertJsonPath('phase', 'success');

        LocalDirectory::removeRecursively($webPath);
    }

    /** 反映中の手動起動は 409 */
    public function test_manual_theme_build_rejects_when_running(): void
    {
        $webPath = $this->configureReflectTesting();

        Sanctum::actingAs($this->admin());

        $state = app(ThemeReflectStateService::class);
        $state->begin(ThemeReflectTrigger::Import);

        $this->postJson('/api/admin/settings/theme-build')->assertStatus(409);

        LocalDirectory::removeRecursively($webPath);
    }

    /** 孤立した running は GET で failed に落とす */
    public function test_theme_reflect_marks_orphan_running_as_failed(): void
    {
        $this->configureReflectTesting();

        Sanctum::actingAs($this->admin());

        $state = app(ThemeReflectStateService::class);
        $state->begin(ThemeReflectTrigger::Import);
        $state->setWorkerPid(999999);

        $this->getJson('/api/admin/settings/theme-reflect')
            ->assertOk()
            ->assertJsonPath('phase', 'failed')
            ->assertJsonPath(
                'operatorMessageKey',
                'ui.settings.themeReflect.failedOrphan',
            );
    }

    /**
     * 反映テスト用の web パスと同期反映を設定する
     */
    private function configureReflectTesting(): string
    {
        $webPath = sys_get_temp_dir().'/shocotte-theme-reflect-'.uniqid('', true);
        mkdir($webPath);
        config(['shocotte.theme.web_path' => $webPath,
            'shocotte.theme.build_command' => 'true',
            'shocotte.theme.restart_command' => '',
            'shocotte.theme.reflect_sync' => true,
        ]);

        return $webPath;
    }
}
