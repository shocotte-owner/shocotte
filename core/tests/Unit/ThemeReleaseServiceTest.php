<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Domain\ThemeBuild\Dto\PreparedThemeBuild;
use App\Domain\ThemeBuild\Services\ThemeBuildWorkspaceService;
use App\Domain\ThemeBuild\Services\ThemeReleaseService;
use App\Support\LocalDirectory;
use RuntimeException;
use Tests\TestCase;

/**
 * 検証済み成果物の保持と安全な参照
 */
final class ThemeReleaseServiceTest extends TestCase
{
    private string $webPath;

    /** 稼働用と候補の混在を検出できるテスト用 Web を作る */
    protected function setUp(): void
    {
        parent::setUp();
        $this->webPath = sys_get_temp_dir().'/shocotte-release-'.uniqid('', true);
        mkdir($this->webPath.'/node_modules', 0700, true);
        mkdir($this->webPath.'/.next', 0700);
        file_put_contents($this->webPath.'/.next/BUILD_ID', 'live-build');
        file_put_contents($this->webPath.'/node_modules/keep', 'dependency');
        config(['shocotte.theme.web_path' => $this->webPath]);
    }

    /** テストが生成したディレクトリだけを破棄する */
    protected function tearDown(): void
    {
        LocalDirectory::removeRecursively($this->webPath);
        parent::tearDown();
    }

    /** 候補は相対パスで保持し、以前の成果物と依存リンクを保持する */
    public function test_retains_each_verified_release_without_overwriting_live_or_previous_artifacts(): void
    {
        $service = $this->app->make(ThemeReleaseService::class);
        $prepared = $this->candidate('first-build');
        $first = $service->retain($prepared);
        $second = $service->retain($this->candidate('second-build'));

        self::assertNotSame($first->relativePath, $second->relativePath);
        self::assertSame('first-build', $service->read($first->relativePath)->buildId);
        self::assertSame('second-build', $service->read($second->relativePath)->buildId);
        self::assertDirectoryDoesNotExist($prepared->workspacePath);
        self::assertSame('../../node_modules', readlink($this->webPath.'/'.$first->relativePath.'/node_modules'));
        self::assertSame('dependency', file_get_contents($this->webPath.'/'.$first->relativePath.'/node_modules/keep'));
        self::assertSame('live-build', file_get_contents($this->webPath.'/.next/BUILD_ID'));

        $next = (new ThemeBuildWorkspaceService)->create($this->webPath);
        self::assertDirectoryDoesNotExist($next.'/.shocotte-releases');
    }

    /** 失敗したビルドや稼働用パスを成功候補として受け入れない */
    public function test_rejects_failed_build_and_paths_outside_generated_workspaces(): void
    {
        $service = $this->app->make(ThemeReleaseService::class);
        foreach ([
            new PreparedThemeBuild(false, 1, '', null),
            new PreparedThemeBuild(true, 0, '', $this->webPath),
            new PreparedThemeBuild(true, 0, '', $this->webPath.'/.next'),
        ] as $prepared) {
            try {
                $service->retain($prepared);
                self::fail('An invalid build was retained.');
            } catch (RuntimeException) {
                self::assertSame('live-build', file_get_contents($this->webPath.'/.next/BUILD_ID'));
                self::assertDirectoryDoesNotExist($this->webPath.'/.shocotte-releases');
            }
        }
    }

    /** 相対パスの探索・稼働用パス・ディレクトリリンクを拒否する */
    public function test_rejects_traversal_and_linked_release_paths(): void
    {
        $service = $this->app->make(ThemeReleaseService::class);
        $release = $service->retain($this->candidate('candidate'));
        $linkedPath = '.shocotte-releases/release-'.str_repeat('a', 24);
        symlink($this->webPath.'/'.$release->relativePath, $this->webPath.'/'.$linkedPath);
        foreach (['.next', '../.next', $release->relativePath.'/../..', $linkedPath] as $path) {
            try {
                $service->read($path);
                self::fail('An invalid release path was accepted.');
            } catch (RuntimeException) {
                self::assertSame('live-build', file_get_contents($this->webPath.'/.next/BUILD_ID'));
            }
        }
    }

    /** メタデータの破損・BUILD_ID の不一致を受理しない */
    public function test_rejects_invalid_metadata_and_mismatched_build_identifiers(): void
    {
        $service = $this->app->make(ThemeReleaseService::class);
        $release = $service->retain($this->candidate('candidate'));
        foreach (['invalid', '[]', '{"version":1,"buildId":"other"}'] as $metadata) {
            file_put_contents($this->webPath.'/'.$release->relativePath.'/.shocotte-release.json', $metadata);
            try {
                $service->read($release->relativePath);
                self::fail('Invalid metadata was accepted.');
            } catch (RuntimeException) {
                self::assertSame('live-build', file_get_contents($this->webPath.'/.next/BUILD_ID'));
            }
        }
    }

    /** リンク先をメタデータの出力で上書きしない */
    public function test_rejects_metadata_links_without_overwriting_their_target(): void
    {
        $prepared = $this->candidate('candidate');
        symlink($this->webPath.'/node_modules/keep', $prepared->workspacePath.'/.shocotte-release.json');
        try {
            $this->app->make(ThemeReleaseService::class)->retain($prepared);
            self::fail('Linked metadata was accepted.');
        } catch (RuntimeException) {
            self::assertSame('dependency', file_get_contents($this->webPath.'/node_modules/keep'));
            self::assertDirectoryExists($prepared->workspacePath);
        }
    }

    /** リリース保存先がリンクなら候補を移動せず、外部の保存先も変更しない */
    public function test_rejects_a_symlinked_release_root_without_consuming_the_candidate(): void
    {
        $prepared = $this->candidate('candidate');
        symlink($this->webPath.'/node_modules', $this->webPath.'/.shocotte-releases');
        try {
            $this->app->make(ThemeReleaseService::class)->retain($prepared);
            self::fail('Linked release directory was accepted.');
        } catch (RuntimeException) {
            self::assertDirectoryExists($prepared->workspacePath);
            self::assertSame(['keep'], array_values(array_diff(scandir($this->webPath.'/node_modules'), ['.', '..'])));
        }
    }

    /** 保持対象の BUILD_ID がパスとして不正なら移動しない */
    public function test_rejects_invalid_build_identifiers_before_retaining_a_release(): void
    {
        $prepared = $this->candidate('../invalid');
        $this->expectException(RuntimeException::class);
        $this->app->make(ThemeReleaseService::class)->retain($prepared);
    }

    /** 成果物のディレクトリ・識別子がリンクなら稼働用を参照させない */
    public function test_rejects_linked_build_artifacts_before_retaining_a_release(): void
    {
        foreach (['.next', '.next/BUILD_ID'] as $target) {
            $prepared = $this->candidate('candidate');
            $path = $prepared->workspacePath.'/'.$target;
            rename($path, $path.'.original');
            symlink($this->webPath.'/'.$target, $path);
            try {
                $this->app->make(ThemeReleaseService::class)->retain($prepared);
                self::fail('Linked build artifacts were accepted.');
            } catch (RuntimeException) {
                self::assertDirectoryExists($prepared->workspacePath);
                self::assertSame('live-build', file_get_contents($this->webPath.'/.next/BUILD_ID'));
            }
        }
    }

    /** 保持後にメタデータがリンクへ置換された場合も参照を拒否する */
    public function test_rejects_linked_metadata_when_reading_an_existing_release(): void
    {
        $service = $this->app->make(ThemeReleaseService::class);
        $release = $service->retain($this->candidate('candidate'));
        $path = $this->webPath.'/'.$release->relativePath.'/.shocotte-release.json';
        rename($path, $path.'.original');
        symlink($path.'.original', $path);
        $this->expectException(RuntimeException::class);
        $service->read($release->relativePath);
    }

    /** 作業コピーへテスト用の検証済み候補を用意する
     *
     * @param string $buildId BUILD_ID
     * @return PreparedThemeBuild 候補
     */
    private function candidate(string $buildId): PreparedThemeBuild
    {
        $workspace = (new ThemeBuildWorkspaceService)->create($this->webPath);
        mkdir($workspace.'/.next', 0700);
        file_put_contents($workspace.'/.next/BUILD_ID', $buildId);

        return new PreparedThemeBuild(true, 0, '', $workspace);
    }
}
