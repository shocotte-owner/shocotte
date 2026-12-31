<?php

declare(strict_types=1);

namespace App\Domain\ThemeBuild\Services;

use App\Domain\ThemeBuild\Dto\PreparedThemeBuild;
use App\Domain\ThemeBuild\Dto\ThemeBuildResult;
use App\Domain\ThemeBuild\Enums\ThemeReflectFailedStep;
use App\Support\LocalDirectory;
use App\Support\ThemeWebPath;
use Illuminate\Support\Facades\File;
use RuntimeException;
use Throwable;

/**
 * 検証済みリリースを公開中の .next へ切り替え、失敗時は直前の配信へ戻す
 */
final readonly class ThemePublicReleaseService
{
    private const string PREVIOUS = '.next.shocotte-previous';

    /**
     * @param ThemeReleaseService       $releases  検証済み成果物の保持
     * @param ThemeBuildArtifactService $artifacts 成果物の BUILD_ID
     * @param ThemeBuildService         $builds    再起動コマンド
     */
    public function __construct(
        private ThemeReleaseService $releases,
        private ThemeBuildArtifactService $artifacts,
        private ThemeBuildService $builds,
    ) {}

    /**
     * 分離ビルドの成功後に公開を切り替える
     *
     * ビルド成功だけでは成功にしない。切替か再起動に失敗したら直前の .next を戻す。
     *
     * @param PreparedThemeBuild $prepared 検証済みの分離ビルド
     */
    public function publish(PreparedThemeBuild $prepared): ThemeBuildResult
    {
        if (! $prepared->success || $prepared->workspacePath === null) {
            return $this->failure($prepared, ThemeReflectFailedStep::Build, $prepared->exitCode === 0 ? 1 : $prepared->exitCode);
        }

        return $this->activate($prepared);
    }

    /**
     * 保持した成果物を公開位置へ置き、再起動まで確認する
     *
     * @param PreparedThemeBuild $prepared 検証済みの分離ビルド
     */
    private function activate(PreparedThemeBuild $prepared): ThemeBuildResult
    {
        $release = $this->releases->retain($prepared);
        $webPath = ThemeWebPath::canonicalDirectory(ThemeWebPath::resolve());
        $live = $webPath.'/.next';
        $previous = $webPath.'/'.self::PREVIOUS;
        $stagedParent = $webPath.'/.tmp/theme-switch-'.bin2hex(random_bytes(8));
        $held = false;
        $switched = false;

        if (is_link($live)) {
            return $this->failure($prepared, ThemeReflectFailedStep::Switch, 1, 'The public theme build cannot be a symbolic link.');
        }

        try {
            $this->stage($webPath, $release->relativePath, $release->buildId, $stagedParent);
            $held = $this->holdCurrent($live, $previous);
            $this->place($stagedParent.'/.next', $live);
            $switched = true;

            return $this->confirm($prepared, $webPath, $live, $previous, $stagedParent, $held, $release->buildId);
        } catch (Throwable $exception) {
            $this->rollback($live, $previous, $held, $switched);
            $this->removeDirectory($stagedParent);

            return $this->failure($prepared, ThemeReflectFailedStep::Switch, 1, $exception->getMessage());
        }
    }

    /**
     * 公開位置へコピーし、BUILD_ID が保持済みリリースと一致することを確認する
     *
     * @param string $webPath      Web ルート
     * @param string $relativePath リリース相対パス
     * @param string $buildId      検証済み BUILD_ID
     * @param string $stagedParent コピー先の親
     */
    private function stage(string $webPath, string $relativePath, string $buildId, string $stagedParent): void
    {
        File::ensureDirectoryExists($stagedParent, 0700);
        LocalDirectory::copyExcept($webPath.'/'.$relativePath.'/.next', $stagedParent.'/.next', []);
        if ($this->artifacts->buildId($stagedParent) !== $buildId) {
            throw new RuntimeException('The staged theme build does not match the verified release.');
        }
    }

    /**
     * 公開中の成果物を退避する
     *
     * @param string $live     公開中の .next
     * @param string $previous 退避先
     * @return boolean 退避したか
     */
    private function holdCurrent(string $live, string $previous): bool
    {
        $this->removeDirectory($previous);
        if (! is_dir($live)) {
            return false;
        }

        if (! rename($live, $previous)) {
            throw new RuntimeException('Unable to hold the current public theme build.');
        }

        return true;
    }

    /**
     * 検証済み成果物を公開位置へ移動する
     *
     * @param string $staged コピー済みの .next
     * @param string $live   公開位置
     */
    private function place(string $staged, string $live): void
    {
        if (! rename($staged, $live)) {
            throw new RuntimeException('Unable to switch the public theme build.');
        }
    }

    /**
     * 再起動と公開中 BUILD_ID を確認し、失敗時は直前の配信へ戻す
     *
     * @param PreparedThemeBuild $prepared     検証済みの分離ビルド
     * @param string             $webPath      Web ルート
     * @param string             $live         公開中の .next
     * @param string             $previous     退避先
     * @param string             $stagedParent コピー先の親
     * @param boolean            $held         退避したか
     * @param string             $buildId      検証済み BUILD_ID
     */
    private function confirm(
        PreparedThemeBuild $prepared,
        string $webPath,
        string $live,
        string $previous,
        string $stagedParent,
        bool $held,
        string $buildId,
    ): ThemeBuildResult {
        [$restarted, $restartMessage] = $this->builds->restart($webPath);
        $restartRequired = trim((string) config('shocotte.theme.restart_command', '')) !== '';
        if ($restartRequired && ! $restarted) {
            $this->rollback($live, $previous, $held, true);
            $this->removeDirectory($stagedParent);

            return $this->failure($prepared, ThemeReflectFailedStep::Restart, 1, $restartMessage);
        }

        if ($this->artifacts->buildId($webPath) !== $buildId) {
            $this->rollback($live, $previous, $held, true);
            $this->removeDirectory($stagedParent);

            return $this->failure($prepared, ThemeReflectFailedStep::Switch, 1, $restartMessage);
        }

        $this->removeDirectory($previous);
        $this->removeDirectory($stagedParent);

        return new ThemeBuildResult(true, 0, $prepared->output, $restarted, $restartMessage);
    }

    /**
     * 反映失敗の結果を作る
     *
     * @param PreparedThemeBuild     $prepared 検証結果
     * @param ThemeReflectFailedStep $step     失敗段階
     * @param integer                $exitCode 終了コード
     * @param string|null            $detail   追記するメッセージ
     */
    private function failure(
        PreparedThemeBuild $prepared,
        ThemeReflectFailedStep $step,
        int $exitCode,
        ?string $detail = null,
    ): ThemeBuildResult {
        $output = $detail === null || $detail === '' ? $prepared->output : $prepared->output."\n".$detail;

        return new ThemeBuildResult(false, $exitCode, $output, false, $detail, $step);
    }

    /**
     * 公開切替の前の .next を戻す
     *
     * @param string  $live     公開中の .next
     * @param string  $previous 切替前の退避先
     * @param boolean $held     切替前の成果物を退避したか
     * @param boolean $switched 新しい成果物を公開位置へ置いたか
     */
    private function rollback(string $live, string $previous, bool $held, bool $switched): void
    {
        if (! $held && ! $switched) {
            return;
        }

        if (is_link($live)) {
            unlink($live);
        } elseif (is_dir($live)) {
            LocalDirectory::removeRecursively($live);
        }

        if (! $held) {
            return;
        }

        if (! is_dir($previous) || ! rename($previous, $live)) {
            throw new RuntimeException('Unable to restore the previous public theme build.');
        }
    }

    /**
     * ディレクトリがあれば削除する
     *
     * @param string $path 削除対象
     */
    private function removeDirectory(string $path): void
    {
        if (is_link($path)) {
            throw new RuntimeException('Theme build directories cannot be symbolic links.');
        }

        LocalDirectory::removeRecursively($path);
    }
}
