<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Domain\ThemeBuild\Services\ThemeBuildWorkspaceService;
use App\Domain\ThemeImport\Dto\PreparedThemeImport;
use App\Domain\ThemeImport\Services\ThemeImportPreparationService;
use App\Support\LocalDirectory;
use App\Support\ThemeWebPath;
use Illuminate\Support\Facades\File;
use RuntimeException;
use Tests\Support\ThemeBuildFixture;
use Tests\TestCase;

/**
 * 取込候補の分離生成・実プロセスによる型検査・共通 CSS 検査
 */
final class ThemeImportPreparationTest extends TestCase
{
    private string $webPath;

    private string $inputDir;

    /** 最小 Web と独立した部品入力を用意する */
    protected function setUp(): void
    {
        parent::setUp();
        $this->webPath = sys_get_temp_dir().'/shocotte-import-preparation-'.uniqid('', true);
        $this->inputDir = $this->webPath.'-input';
        ThemeBuildFixture::create(ThemeWebPath::resolve(), $this->webPath);
        mkdir($this->inputDir, 0700);
        mkdir($this->webPath.'/.next', 0700);
        file_put_contents($this->inputDir.'/source.ts', 'export const imported = true;');
        file_put_contents($this->webPath.'/.next/BUILD_ID', 'live-build');
        file_put_contents($this->webPath.'/src/registry.generated.ts', '// live registry');
        file_put_contents($this->webPath.'/.shocotte-theme-reload', 'live-marker');
        file_put_contents($this->webPath.'/next-env.d.ts', '// live types');
        File::copy(base_path('tests/Fixtures/ThemeBuild/import.cjs'), $this->webPath.'/import.cjs');
        config(['shocotte.theme.web_path' => $this->webPath,
            'shocotte.theme.import_command' => 'node import.cjs \'[0,0]\' {slug} {input}',
            'shocotte.theme.import_registry_command' => 'node -e \'require("node:fs").writeFileSync("src/registry.generated.ts","// candidate registry")\'',
            'shocotte.theme.build_command' => 'node node_modules/typescript/lib/tsc.js --ignoreConfig --noEmit --skipLibCheck --types node --target es2022 --module nodenext --moduleResolution nodenext src/themes/imported/index.ts && node build.cjs \'[0,0,"flex"]\'',
        ]);
    }

    /** テスト用 Web と入力だけを削除する */
    protected function tearDown(): void
    {
        LocalDirectory::removeRecursively($this->webPath);
        LocalDirectory::removeRecursively($this->inputDir);
        parent::tearDown();
    }

    /** 正常な候補は検証済みコピーと元の TOP 抽出結果を保持する */
    public function test_success_keeps_only_the_validated_candidate_without_publishing_it(): void
    {
        $prepared = $this->prepare();
        self::assertTrue($prepared->result->success, $prepared->result->output);
        self::assertNotNull($prepared->workspacePath);
        self::assertSame('candidate-build', file_get_contents($prepared->workspacePath.'/.next/BUILD_ID'));
        self::assertStringContainsString('Candidate TOP', $prepared->cliOutput);
        self::assertStringContainsString('Verified imported theme classes', $prepared->result->output);
        $this->assertLiveUnchanged();
        $this->app->make(ThemeBuildWorkspaceService::class)->discard($this->webPath, $prepared->workspacePath);
        self::assertDirectoryExists($this->webPath.'/node_modules');
    }

    /** 構文・型・import の不正を未使用テーマでも受理しない */
    public function test_rejects_generated_syntax_type_and_import_errors_before_publication(): void
    {
        foreach (['export const broken = ;', 'export const broken: string = 123;', 'export { missing } from "./not-found";'] as $source) {
            file_put_contents($this->inputDir.'/source.ts', $source);
            $prepared = $this->prepare();
            self::assertFalse($prepared->result->success);
            self::assertStringContainsString('error TS', $prepared->result->output);
            self::assertNull($prepared->workspacePath);
            self::assertSame([], glob($this->webPath.'/.tmp/theme-build-*'));
            $this->assertLiveUnchanged();
        }
        file_put_contents($this->inputDir.'/source.ts', 'export const imported = true;');
        self::assertTrue($this->prepare()->result->success);
    }

    /** 部分生成後の CLI 失敗は登録・ビルドせず破棄する */
    public function test_failed_generation_does_not_leave_candidate_sources(): void
    {
        config(['shocotte.theme.import_command' => 'node import.cjs \'[2,0]\' {slug} {input}']);
        $prepared = $this->prepare();
        self::assertFalse($prepared->result->success);
        self::assertSame(2, $prepared->result->exitCode);
        self::assertNull($prepared->workspacePath);
        self::assertSame([], glob($this->webPath.'/.tmp/theme-build-*'));
        $this->assertLiveUnchanged();
    }

    /** registry の失敗も候補成功にしない */
    public function test_failed_registry_discards_generated_sources(): void
    {
        config(['shocotte.theme.import_registry_command' => 'sh -c "echo registry-failed; exit 3"']);
        $prepared = $this->prepare();
        self::assertFalse($prepared->result->success);
        self::assertStringContainsString('registry-failed', $prepared->result->output);
        self::assertSame([], glob($this->webPath.'/.tmp/theme-build-*'));
        $this->assertLiveUnchanged();
    }

    /** 生成 CSS 欠落はビルドの終了コードが成功でも拒否する */
    public function test_missing_css_rejects_the_candidate(): void
    {
        config(['shocotte.theme.build_command' => 'node build.cjs \'[0,0,"grid"]\'']);
        $prepared = $this->prepare();
        self::assertFalse($prepared->result->success);
        self::assertStringContainsString('class "flex" is missing from built CSS', $prepared->result->output);
        self::assertSame([], glob($this->webPath.'/.tmp/theme-build-*'));
        $this->assertLiveUnchanged();
    }

    /** CLI のタイムアウト後は候補を破棄し、再取込できる */
    public function test_generation_timeout_discards_the_candidate_and_allows_retry(): void
    {
        config(['shocotte.theme.import_command' => 'node import.cjs \'[0,5000]\' {slug} {input}',
            'shocotte.theme.import_timeout_seconds' => 1,
        ]);
        $prepared = $this->prepare();
        self::assertFalse($prepared->result->success);
        self::assertSame(124, $prepared->result->exitCode);
        self::assertNull($prepared->workspacePath);
        self::assertSame([], glob($this->webPath.'/.tmp/theme-build-*'));
        $this->assertLiveUnchanged();
        config(['shocotte.theme.import_command' => 'node import.cjs \'[0,0]\' {slug} {input}']);
        self::assertTrue($this->prepare()->result->success);
    }

    /** 生成成功の終了コードだけで必須成果物なしの候補を受け入れない */
    public function test_missing_generated_files_are_rejected_and_cleaned(): void
    {
        config(['shocotte.theme.import_command' => 'true']);
        try {
            $this->prepare();
            self::fail('Missing generated theme files were accepted.');
        } catch (RuntimeException) {
            self::assertSame([], glob($this->webPath.'/.tmp/theme-build-*'));
            $this->assertLiveUnchanged();
        }
    }

    /** ビルド途中のタイムアウトも部分成果物を残さず再実行できる */
    public function test_build_timeout_discards_partial_artifacts_and_allows_retry(): void
    {
        config(['shocotte.theme.build_command' => 'node build.cjs \'[0,5000,"flex"]\'',
            'shocotte.theme.build_timeout_seconds' => 1,
        ]);
        $prepared = $this->prepare();
        self::assertFalse($prepared->result->success);
        self::assertSame(124, $prepared->result->exitCode);
        self::assertNull($prepared->workspacePath);
        self::assertSame([], glob($this->webPath.'/.tmp/theme-build-*'));
        $this->assertLiveUnchanged();
        config(['shocotte.theme.build_command' => 'node build.cjs \'[0,0,"flex"]\'']);
        self::assertTrue($this->prepare()->result->success);
    }

    /** ビルド成功の終了コードでも成果物不在なら例外後にコピーを破棄する */
    public function test_missing_build_artifacts_are_rejected_and_cleaned(): void
    {
        config(['shocotte.theme.build_command' => 'true']);
        try {
            $this->prepare();
            self::fail('Missing build artifacts were accepted.');
        } catch (RuntimeException) {
            self::assertSame([], glob($this->webPath.'/.tmp/theme-build-*'));
            $this->assertLiveUnchanged();
        }
    }

    /** 内部サービスで新規候補を準備する */
    private function prepare(): PreparedThemeImport
    {
        return $this->app->make(ThemeImportPreparationService::class)->prepare('imported', $this->inputDir);
    }

    /** 稼働用ソース・登録・成果物と入力の不変性を確認する */
    private function assertLiveUnchanged(): void
    {
        self::assertDirectoryDoesNotExist($this->webPath.'/src/themes/imported');
        self::assertSame('// live registry', file_get_contents($this->webPath.'/src/registry.generated.ts'));
        self::assertSame('live-build', file_get_contents($this->webPath.'/.next/BUILD_ID'));
        self::assertSame('live-marker', file_get_contents($this->webPath.'/.shocotte-theme-reload'));
        self::assertSame('// live types', file_get_contents($this->webPath.'/next-env.d.ts'));
        self::assertFileExists($this->inputDir.'/source.ts');
    }
}
