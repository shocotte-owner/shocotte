<?php

declare(strict_types=1);

namespace App\Domain\ThemeBuild\Services;

use App\Support\LocalDirectory;
use App\Support\ThemeWebPath;
use Illuminate\Support\Facades\File;
use RuntimeException;
use Throwable;

/**
 * 稼働用 Web ソースと成果物から独立したビルド用コピーを管理する
 */
final class ThemeBuildWorkspaceService
{
    private const array EXCLUDED_NAMES = [
        '.git', '.next', '.next.shocotte-backup', '.next.shocotte-previous', '.tmp', '.shocotte-releases', 'node_modules',
        'out', 'build', 'playwright-report', 'test-results', 'blob-report',
        '.shocotte-theme-reload', 'tsconfig.tsbuildinfo',
    ];

    /**
     * 依存パッケージだけを共有し、ソース・設定・公開ファイルをコピーする
     *
     * @param string $webPath Web ソース
     * @return string 作業ディレクトリ
     *
     * @throws Throwable 作業ディレクトリを準備できない場合
     */
    public function create(string $webPath): string
    {
        $root = $this->workspaceRoot($webPath);
        $workspace = $root.'/theme-build-'.bin2hex(random_bytes(12));
        File::makeDirectory($workspace, 0700);

        try {
            LocalDirectory::copyExcept($webPath, $workspace, self::EXCLUDED_NAMES);
            $dependencies = realpath($webPath.'/node_modules');
            if ($dependencies === false || ! is_dir($dependencies) || ! symlink('../../node_modules', $workspace.'/node_modules')) {
                throw new RuntimeException('Installed Web dependencies are required to prepare a theme build.');
            }
        } catch (Throwable $exception) {
            $this->discard($webPath, $workspace);

            throw $exception;
        }

        return $workspace;
    }

    /**
     * このサービスが作成した作業ディレクトリだけを破棄する
     *
     * @param string $webPath   Web ソース
     * @param string $workspace 作業ディレクトリ
     *
     * @throws RuntimeException 破棄対象が作業ディレクトリではない場合
     */
    public function discard(string $webPath, string $workspace): void
    {
        $this->assertOwnedPath($webPath, $workspace);
        LocalDirectory::removeRecursively($workspace);
    }

    /**
     * このサービスが生成する作業パスだけを受け入れる
     *
     * @param string $webPath   Web ソース
     * @param string $workspace 作業パス
     *
     * @throws RuntimeException 対象が作業パスではない場合
     */
    public function assertOwnedPath(string $webPath, string $workspace): void
    {
        $root = $this->workspaceRoot($webPath);
        if (dirname($workspace) !== $root || preg_match('/^theme-build-[a-f0-9]{24}$/', basename($workspace)) !== 1 || is_link($workspace)) {
            throw new RuntimeException('Invalid theme build workspace.');
        }
    }

    /**
     * Web 内の作業用ディレクトリを解決する
     *
     * @param string $webPath Web ソース
     *
     * @throws RuntimeException Web または作業用ディレクトリが不正な場合
     */
    private function workspaceRoot(string $webPath): string
    {
        $resolved = ThemeWebPath::canonicalDirectory($webPath);
        if (is_link($resolved.'/.tmp')) {
            throw new RuntimeException('Invalid Web workspace directory.');
        }

        $root = $resolved.'/.tmp';
        File::ensureDirectoryExists($root, 0700);

        return $root;
    }
}
