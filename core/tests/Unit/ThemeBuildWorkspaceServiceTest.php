<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Domain\ThemeBuild\Services\ThemeBuildWorkspaceService;
use App\Support\LocalDirectory;
use RuntimeException;
use Tests\TestCase;

/**
 * テーマの作業コピーと安全な破棄
 */
final class ThemeBuildWorkspaceServiceTest extends TestCase
{
    private string $webPath;

    /** テスト専用の Web ソースと依存ファイルを用意する */
    protected function setUp(): void
    {
        parent::setUp();
        $this->webPath = sys_get_temp_dir().'/shocotte-workspace-'.uniqid('', true);
        mkdir($this->webPath.'/node_modules', 0700, true);
        mkdir($this->webPath.'/.next', 0700);
        file_put_contents($this->webPath.'/node_modules/keep', 'dependency');
        file_put_contents($this->webPath.'/.next/BUILD_ID', 'live');
        file_put_contents($this->webPath.'/.env.local', 'configuration');
    }

    /** 作業コピーだけを消し、共有依存へのリンクを再帰削除しない */
    protected function tearDown(): void
    {
        LocalDirectory::removeRecursively($this->webPath);
        parent::tearDown();
    }

    /** ソース・設定は独立し、稼働成果物と他の作業コピーを含めない */
    public function test_copies_independent_sources_and_only_shares_dependencies(): void
    {
        $service = new ThemeBuildWorkspaceService;
        $first = $service->create($this->webPath);
        $second = $service->create($this->webPath);
        self::assertNotSame($first, $second);
        self::assertDirectoryDoesNotExist($first.'/.next');
        self::assertDirectoryDoesNotExist($second.'/.tmp');
        self::assertTrue(is_link($first.'/node_modules'));
        self::assertSame('../../node_modules', readlink($first.'/node_modules'));
        file_put_contents($first.'/.env.local', 'changed');
        self::assertSame('configuration', file_get_contents($this->webPath.'/.env.local'));

        $service->discard($this->webPath, $first);
        self::assertFileExists($this->webPath.'/node_modules/keep');
        self::assertDirectoryExists($second);
        self::assertSame('live', file_get_contents($this->webPath.'/.next/BUILD_ID'));
    }

    /** 稼働用成果物や作業用ルート全体は破棄対象にできない */
    public function test_rejects_removal_outside_a_generated_workspace(): void
    {
        $service = new ThemeBuildWorkspaceService;
        foreach ([$this->webPath, $this->webPath.'/.next', $this->webPath.'/.tmp'] as $target) {
            try {
                $service->discard($this->webPath, $target);
                self::fail('Unsafe workspace removal was accepted.');
            } catch (RuntimeException) {
                self::assertFileExists($this->webPath.'/.next/BUILD_ID');
            }
        }
    }

    /** 作業用ルートを外部へのリンクにはできない */
    public function test_rejects_a_symlinked_workspace_root(): void
    {
        symlink($this->webPath.'/node_modules', $this->webPath.'/.tmp');
        $this->expectException(RuntimeException::class);
        (new ThemeBuildWorkspaceService)->create($this->webPath);
    }

    /** 準備途中で失敗しても作業コピーだけを消し、元の設定と成果物を残す */
    public function test_failed_preparation_removes_only_the_partial_copy(): void
    {
        LocalDirectory::removeRecursively($this->webPath.'/node_modules');
        try {
            (new ThemeBuildWorkspaceService)->create($this->webPath);
            self::fail('Missing dependencies were accepted.');
        } catch (RuntimeException) {
            self::assertSame([], glob($this->webPath.'/.tmp/theme-build-*'));
            self::assertSame('configuration', file_get_contents($this->webPath.'/.env.local'));
            self::assertSame('live', file_get_contents($this->webPath.'/.next/BUILD_ID'));
        }
    }
}
