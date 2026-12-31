<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Models\User;
use App\Support\LocalDirectory;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

/** 公開テーマ反映ビルド API */
final class ThemeBuildApiTest extends TestCase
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

    /** 管理者は設定済みコマンドで反映を開始できる */
    public function test_admin_can_run_theme_build(): void
    {
        $webPath = $this->makeTemporaryWebDirectory();
        config(['shocotte.theme.web_path' => $webPath,
            'shocotte.theme.build_command' => 'true',
            'shocotte.theme.restart_command' => '',
            'shocotte.theme.reflect_sync' => true,
        ]);

        Sanctum::actingAs($this->admin());

        $this->postJson('/api/admin/settings/theme-build')
            ->assertStatus(202)
            ->assertJsonPath('phase', 'success');

        LocalDirectory::removeRecursively($webPath);
    }

    /** web パス未設定時は 422 */
    public function test_theme_build_rejects_when_web_path_missing(): void
    {
        config(['shocotte.theme.web_path' => '/path/does/not/exist-shocotte']);

        Sanctum::actingAs($this->admin());

        $this->postJson('/api/admin/settings/theme-build')->assertUnprocessable();
    }

    /** 編集者は設定 API と同様に 403 */
    public function test_theme_build_forbidden_for_editor(): void
    {
        Sanctum::actingAs(User::factory()->editor()->create());

        $this->postJson('/api/admin/settings/theme-build')->assertForbidden();
    }

    /** 本番ビルド以外は dev 用 .next を退避しない */
    public function test_theme_build_skips_next_backup_for_non_production_command(): void
    {
        $webPath = $this->makeTemporaryWebDirectory();
        $nextDir = $webPath.DIRECTORY_SEPARATOR.'.next';
        mkdir($nextDir);
        file_put_contents($nextDir.DIRECTORY_SEPARATOR.'marker', 'keep');

        config(['shocotte.theme.web_path' => $webPath,
            'shocotte.theme.build_command' => 'true',
            'shocotte.theme.restart_command' => '',
            'shocotte.theme.reflect_sync' => true,
        ]);

        Sanctum::actingAs($this->admin());

        $this->postJson('/api/admin/settings/theme-build')
            ->assertStatus(202)
            ->assertJsonPath('phase', 'success');

        $this->assertFileExists($nextDir.DIRECTORY_SEPARATOR.'marker');
        $this->assertDirectoryDoesNotExist(
            $webPath.DIRECTORY_SEPARATOR.'.next.shocotte-backup',
        );

        LocalDirectory::removeRecursively($webPath);
    }

    /** テスト用の一時 web ディレクトリを作る */
    private function makeTemporaryWebDirectory(): string
    {
        $path = sys_get_temp_dir().'/shocotte-theme-build-'.uniqid('', true);
        mkdir($path);

        return $path;
    }
}
