<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Domain\ThemeBuild\Actions\RunThemeBuildAction;
use App\Domain\ThemeBuild\Services\ThemeBuildWorkspaceService;
use App\Domain\ThemeBuild\Services\ThemeReleaseService;
use App\Support\LocalDirectory;
use App\Support\ThemeWebPath;
use RuntimeException;
use Tests\Support\ThemeBuildFixture;
use Tests\TestCase;

/**
 * 実プロセスと CSS 検査による分離ビルドの契約
 */
final class ThemeBuildPreparationTest extends TestCase
{
    private string $webPath;

    /** 実際の CSS 検査スクリプトと最小の Web ソースを用意する */
    protected function setUp(): void
    {
        parent::setUp();
        $source = ThemeWebPath::resolve();
        $this->webPath = sys_get_temp_dir().'/shocotte-build-preparation-'.uniqid('', true);
        ThemeBuildFixture::create($source, $this->webPath);
        foreach (['src/themes/sample', '.next/static/css'] as $directory) {
            mkdir($this->webPath.'/'.$directory, 0700, true);
        }
        file_put_contents($this->webPath.'/src/themes/sample/cms-html-source.ts', 'export const cmsHtmlSource = `<div class="flex"></div>`;');
        file_put_contents($this->webPath.'/.next/BUILD_ID', 'live-build');
        file_put_contents($this->webPath.'/.next/static/css/theme.css', '.live{display:block}');
        file_put_contents($this->webPath.'/next-env.d.ts', '// live types');
        file_put_contents($this->webPath.'/.shocotte-theme-reload', 'live-marker');
        file_put_contents($this->webPath.'/src/registry.generated.ts', '// live registry');
        config(['shocotte.theme.web_path' => $this->webPath,
            'shocotte.theme.build_command' => 'node build.cjs \'[0,0,"flex"]\'',
            'shocotte.theme.restart_command' => 'touch restart-called',
        ]);
    }

    /** テストが作成したディレクトリだけを破棄する */
    protected function tearDown(): void
    {
        LocalDirectory::removeRecursively($this->webPath);
        parent::tearDown();
    }

    /** 成功時は検証済み成果物を保持するが、公開成果物と再起動マーカーを変えない */
    public function test_success_retains_verified_artifacts_without_changing_live_files(): void
    {
        $result = $this->app->make(RunThemeBuildAction::class)->execute();
        self::assertTrue($result->success, $result->output);
        self::assertNotNull($result->workspacePath);
        self::assertSame('candidate-build', file_get_contents($result->workspacePath.'/.next/BUILD_ID'));
        self::assertStringContainsString('Verified imported theme classes', $result->output);
        $this->assertLiveUnchanged();
        $this->app->make(ThemeBuildWorkspaceService::class)->discard($this->webPath, $result->workspacePath);
        self::assertDirectoryExists($this->webPath.'/node_modules');
    }

    /** 実際の CSS 検証を通った候補は保持後も同じ依存と成果物を参照できる */
    public function test_verified_build_can_be_retained_and_read_using_a_relative_reference(): void
    {
        $prepared = $this->app->make(RunThemeBuildAction::class)->execute();
        self::assertTrue($prepared->success, $prepared->output);
        $service = $this->app->make(ThemeReleaseService::class);
        $release = $service->retain($prepared);
        $retained = $service->read($release->relativePath);

        self::assertSame($release->buildId, $retained->buildId);
        self::assertSame('candidate-build', $retained->buildId);
        self::assertFileExists($this->webPath.'/'.$release->relativePath.'/node_modules/tsx/dist/cli.mjs');
        $this->assertLiveUnchanged();
    }

    /** ビルド失敗は候補だけを破棄し、次のビルドを妨げない */
    public function test_failed_build_is_discarded_and_can_be_retried(): void
    {
        config(['shocotte.theme.build_command' => 'node build.cjs \'[2,0,"flex"]\'']);
        $result = $this->app->make(RunThemeBuildAction::class)->execute();
        self::assertFalse($result->success);
        self::assertSame(2, $result->exitCode);
        self::assertNull($result->workspacePath);
        self::assertSame([], glob($this->webPath.'/.tmp/theme-build-*'));
        $this->assertLiveUnchanged();
        config(['shocotte.theme.build_command' => 'node build.cjs \'[0,0,"flex"]\'']);
        self::assertTrue($this->app->make(RunThemeBuildAction::class)->execute()->success);
    }

    /** CSS 欠落は成功扱いせず、作業コピーだけを破棄する */
    public function test_missing_built_css_is_rejected_before_retaining_artifacts(): void
    {
        config(['shocotte.theme.build_command' => 'node build.cjs \'[0,0,"grid"]\'']);
        $result = $this->app->make(RunThemeBuildAction::class)->execute();
        self::assertFalse($result->success);
        self::assertStringContainsString('class "flex" is missing from built CSS', $result->output);
        self::assertSame([], glob($this->webPath.'/.tmp/theme-build-*'));
        $this->assertLiveUnchanged();
    }

    /** タイムアウト時も稼働用成果物を変更せず、次の実行を妨げない */
    public function test_timeout_discards_partial_artifacts_and_can_be_retried(): void
    {
        config(['shocotte.theme.build_command' => 'node build.cjs \'[0,5000,"flex"]\'',
            'shocotte.theme.build_timeout_seconds' => 1,
        ]);
        $result = $this->app->make(RunThemeBuildAction::class)->execute();
        self::assertFalse($result->success);
        self::assertSame(124, $result->exitCode);
        self::assertSame([], glob($this->webPath.'/.tmp/theme-build-*'));
        $this->assertLiveUnchanged();
        config(['shocotte.theme.build_command' => 'node build.cjs \'[0,0,"flex"]\'',
            'shocotte.theme.build_timeout_seconds' => 30,
        ]);
        self::assertTrue($this->app->make(RunThemeBuildAction::class)->execute()->success);
    }

    /** 終了コードが成功でも Next.js 成果物がなければ保持しない */
    public function test_success_without_build_artifacts_is_rejected_and_cleaned(): void
    {
        config(['shocotte.theme.build_command' => 'true']);
        try {
            $this->app->make(RunThemeBuildAction::class)->execute();
            self::fail('Missing build artifacts were accepted.');
        } catch (RuntimeException) {
            self::assertSame([], glob($this->webPath.'/.tmp/theme-build-*'));
            $this->assertLiveUnchanged();
        }
    }

    /** タイムアウト無効の設定は CSS 検査にも適用する */
    public function test_zero_timeout_keeps_css_validation_unlimited(): void
    {
        config(['shocotte.theme.build_timeout_seconds' => 0]);
        $result = $this->app->make(RunThemeBuildAction::class)->execute();
        self::assertTrue($result->success, $result->output);
        $this->assertLiveUnchanged();
    }

    /** ビルド・CSS 検査が稼働用ファイルを書き換えていないことを確認する */
    private function assertLiveUnchanged(): void
    {
        self::assertSame('live-build', file_get_contents($this->webPath.'/.next/BUILD_ID'));
        self::assertSame('.live{display:block}', file_get_contents($this->webPath.'/.next/static/css/theme.css'));
        self::assertSame('// live types', file_get_contents($this->webPath.'/next-env.d.ts'));
        self::assertSame('// live registry', file_get_contents($this->webPath.'/src/registry.generated.ts'));
        self::assertSame('live-marker', file_get_contents($this->webPath.'/.shocotte-theme-reload'));
        self::assertFileDoesNotExist($this->webPath.'/restart-called');
        self::assertDirectoryDoesNotExist($this->webPath.'/.next.shocotte-backup');
    }
}
