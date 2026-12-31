<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Domain\ThemeBuild\Actions\RunThemeBuildAction;
use App\Domain\ThemeBuild\Enums\ThemeReflectFailedStep;
use App\Domain\ThemeBuild\Services\ThemePublicReleaseService;
use App\Models\User;
use App\Support\LocalDirectory;
use App\Support\ThemeWebPath;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\Support\ThemeBuildFixture;
use Tests\TestCase;

/**
 * 分離ビルド成功後の公開切替と、失敗時の直前配信への復旧
 */
final class ThemePublicReleaseTest extends TestCase
{
    use RefreshDatabase;

    /** 本番の npm run build と同じく公開成果物を切り替えるテスト用コマンド */
    private const string PUBLIC_BUILD = 'node build.cjs \'[0,0,"flex"]\' && node -e \'process.exit(0)\' run build';

    private string $webPath;

    /** 検証済み CSS を作れる最小の Web と、公開中の成果物を用意する */
    protected function setUp(): void
    {
        parent::setUp();
        $this->resetThemeReflectStorage();
        $source = ThemeWebPath::resolve();
        $this->webPath = sys_get_temp_dir().'/shocotte-public-release-'.uniqid('', true);
        ThemeBuildFixture::create($source, $this->webPath);
        mkdir($this->webPath.'/src/themes/sample', 0700, true);
        mkdir($this->webPath.'/.next/static/css', 0700, true);
        file_put_contents(
            $this->webPath.'/src/themes/sample/cms-html-source.ts',
            'export const cmsHtmlSource = `<div class="flex"></div>`;',
        );
        file_put_contents($this->webPath.'/.next/BUILD_ID', 'live-build');
        file_put_contents($this->webPath.'/.next/static/css/theme.css', '.live{display:block}');
        config(['shocotte.theme.web_path' => $this->webPath,
            'shocotte.theme.build_command' => self::PUBLIC_BUILD,
            'shocotte.theme.restart_command' => 'touch restart-called',
            'shocotte.theme.reflect_sync' => true,
            'shocotte.theme.build_timeout_seconds' => 30,
        ]);
    }

    /** テストが作成したディレクトリだけを破棄する */
    protected function tearDown(): void
    {
        LocalDirectory::removeRecursively($this->webPath);
        parent::tearDown();
    }

    /** 不正な起動契機ではビルドも再起動も実行しない */
    public function test_reflect_command_rejects_invalid_trigger_without_publishing(): void
    {
        $this->artisan('shocotte:theme-reflect-run', ['--trigger' => ['manual']])
            ->expectsOutput('Invalid trigger')
            ->assertFailed();

        self::assertSame('live-build', file_get_contents($this->webPath.'/.next/BUILD_ID'));
        self::assertFileDoesNotExist($this->webPath.'/restart-called');
    }

    /** 管理画面の反映 API は、切替と再起動のあとでだけ成功にする */
    public function test_reflect_api_switches_public_artifact_only_after_verified_build_and_restart(): void
    {
        Sanctum::actingAs(User::factory()->admin()->create());

        $this->postJson('/api/admin/settings/theme-build')
            ->assertStatus(202)
            ->assertJsonPath('phase', 'success');

        self::assertSame('candidate-build', file_get_contents($this->webPath.'/.next/BUILD_ID'));
        self::assertStringContainsString('.flex', file_get_contents($this->webPath.'/.next/static/css/theme.css'));
        self::assertFileExists($this->webPath.'/restart-called');
        self::assertDirectoryDoesNotExist($this->webPath.'/.next.shocotte-previous');
        self::assertNotEmpty(glob($this->webPath.'/.shocotte-releases/release-*'));
    }

    /** 再起動に失敗したら直前の配信へ戻し、次の反映を実行できる */
    public function test_restart_failure_restores_previous_delivery_and_allows_retry(): void
    {
        config(['shocotte.theme.restart_command' => 'exit 1']);
        Sanctum::actingAs(User::factory()->admin()->create());

        $this->postJson('/api/admin/settings/theme-build')->assertUnprocessable();
        $this->getJson('/api/admin/settings/theme-reflect')
            ->assertOk()
            ->assertJsonPath('phase', 'failed')
            ->assertJsonPath('failedStep', 'restart');

        self::assertSame('live-build', file_get_contents($this->webPath.'/.next/BUILD_ID'));
        self::assertSame('.live{display:block}', file_get_contents($this->webPath.'/.next/static/css/theme.css'));
        self::assertDirectoryDoesNotExist($this->webPath.'/.next.shocotte-previous');

        config(['shocotte.theme.restart_command' => 'touch restart-called']);
        $this->postJson('/api/admin/settings/theme-build')
            ->assertStatus(202)
            ->assertJsonPath('phase', 'success');
        self::assertSame('candidate-build', file_get_contents($this->webPath.'/.next/BUILD_ID'));
    }

    /** ビルド失敗では公開中の成果物を動かさない */
    public function test_failed_public_build_keeps_the_live_artifact(): void
    {
        config(['shocotte.theme.build_command' => 'node build.cjs \'[2,0,"flex"]\' && node -e \'process.exit(0)\' run build']);
        Sanctum::actingAs(User::factory()->admin()->create());

        $this->postJson('/api/admin/settings/theme-build')->assertUnprocessable();
        $this->getJson('/api/admin/settings/theme-reflect')
            ->assertOk()
            ->assertJsonPath('phase', 'failed')
            ->assertJsonPath('failedStep', 'build');

        self::assertSame('live-build', file_get_contents($this->webPath.'/.next/BUILD_ID'));
        self::assertFileDoesNotExist($this->webPath.'/restart-called');
        self::assertDirectoryDoesNotExist($this->webPath.'/.shocotte-releases');
    }

    /** タイムアウトでも公開中の成果物を動かさず、次の反映を実行できる */
    public function test_timeout_keeps_the_live_artifact_and_allows_retry(): void
    {
        config(['shocotte.theme.build_command' => 'node build.cjs \'[0,5000,"flex"]\' && node -e \'process.exit(0)\' run build',
            'shocotte.theme.build_timeout_seconds' => 1,
        ]);
        Sanctum::actingAs(User::factory()->admin()->create());

        $this->postJson('/api/admin/settings/theme-build')->assertUnprocessable();
        $this->getJson('/api/admin/settings/theme-reflect')
            ->assertOk()
            ->assertJsonPath('phase', 'failed')
            ->assertJsonPath('failedStep', 'build');
        self::assertSame('live-build', file_get_contents($this->webPath.'/.next/BUILD_ID'));

        config(['shocotte.theme.build_command' => self::PUBLIC_BUILD,
            'shocotte.theme.build_timeout_seconds' => 30,
        ]);
        $this->postJson('/api/admin/settings/theme-build')
            ->assertStatus(202)
            ->assertJsonPath('phase', 'success');
        self::assertSame('candidate-build', file_get_contents($this->webPath.'/.next/BUILD_ID'));
    }

    /** 公開位置へコピーできない成果物は切り替えず、直前の配信を残す */
    public function test_switch_failure_leaves_the_live_artifact_in_place(): void
    {
        $prepared = $this->app->make(RunThemeBuildAction::class)->execute();
        self::assertTrue($prepared->success, $prepared->output);
        symlink(
            $prepared->workspacePath.'/.next/static',
            $prepared->workspacePath.'/.next/linked-static',
        );

        $result = $this->app->make(ThemePublicReleaseService::class)->publish($prepared);

        self::assertFalse($result->success);
        self::assertSame(ThemeReflectFailedStep::Switch, $result->failedStep);
        self::assertSame('live-build', file_get_contents($this->webPath.'/.next/BUILD_ID'));
        self::assertDirectoryDoesNotExist($this->webPath.'/.next.shocotte-previous');
    }
}
