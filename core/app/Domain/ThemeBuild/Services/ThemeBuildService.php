<?php

declare(strict_types=1);

namespace App\Domain\ThemeBuild\Services;

use App\Domain\ThemeBuild\Dto\ThemeBuildResult;
use App\Domain\ThemeBuild\Exceptions\ThemeBuildNotConfigured;
use App\Support\ThemeWebPath;
use RuntimeException;
use Symfony\Component\Process\Process;

/**
 * 開発用のテーマ反映コマンドを実行する
 *
 * 公開成果物を作る本番ビルドは、分離した検証のあと ThemePublicReleaseService が切り替える。
 */
final class ThemeBuildService
{
    private const int OUTPUT_LIMIT = 8000;

    /**
     * 開発用コマンドを稼働中の Web で実行する
     *
     * 公開成果物を作るコマンドはここでは実行しない。反映 API は分離ビルド後に切り替える。
     *
     * @throws ThemeBuildNotConfigured Web パスが未設定、または公開成果物を差し替えるコマンドの場合
     */
    public function run(): ThemeBuildResult
    {
        $webPath = ThemeWebPath::resolve();
        if ($webPath === '' || ! is_dir($webPath)) {
            throw new ThemeBuildNotConfigured('ui.settings.themeBuild.webPathMissing');
        }

        $buildCommand = (string) config('shocotte.theme.build_command', 'npm run build');
        if ($this->publishesNextArtifact($buildCommand)) {
            throw new RuntimeException('A public theme build is switched only after a verified release.');
        }

        $timeout = (int) config('shocotte.theme.build_timeout_seconds', 900);
        $process = Process::fromShellCommandline($buildCommand, $webPath, null, null, $timeout);
        $process->run();
        $output = $this->tailOutput($process->getOutput().$process->getErrorOutput());
        if (! $process->isSuccessful()) {
            return new ThemeBuildResult(false, $process->getExitCode() ?? 1, $output, false, null);
        }

        [$restarted, $restartMessage] = $this->restart($webPath);

        return new ThemeBuildResult(true, 0, $output, $restarted, $restartMessage);
    }

    /**
     * 本番ビルドの成果物を公開ディレクトリへ切り替えるコマンドか
     *
     * 開発時の prebuild は registry 生成だけで、稼働中の .next は切り替えない。
     *
     * @param string $buildCommand 実行するビルドコマンド文字列
     */
    public function publishesNextArtifact(string $buildCommand): bool
    {
        $normalized = preg_replace('/\s+/', ' ', trim($buildCommand)) ?? '';
        if ($normalized === '') {
            return true;
        }

        if (str_contains($normalized, 'prebuild')) {
            return false;
        }

        return preg_match('/\b(next build|run build)\b/', $normalized) === 1;
    }

    /**
     * 設定されていれば Next 再起動コマンドを実行する
     *
     * @param string $webPath Web ディレクトリ
     * @return array{0: bool, 1: string|null}
     */
    public function restart(string $webPath): array
    {
        $restartCommand = trim((string) config('shocotte.theme.restart_command', ''));
        if ($restartCommand === '') {
            return [false, (string) trans('admin.ui.settings.themeBuild.restartCommandMissing')];
        }

        $timeout = (int) config('shocotte.theme.restart_timeout_seconds', 120);
        $process = Process::fromShellCommandline($restartCommand, $webPath, null, null, $timeout);
        $process->run();
        if (! $process->isSuccessful()) {
            return [false, (string) trans('admin.ui.settings.themeBuild.restartFailed')];
        }

        return [true, null];
    }

    /**
     * ログ末尾を API 応答用に切り詰める
     *
     * @param  string $output コマンド出力
     */
    private function tailOutput(string $output): string
    {
        if (strlen($output) <= self::OUTPUT_LIMIT) {
            return $output;
        }

        return '...(truncated)...'.substr($output, -self::OUTPUT_LIMIT);
    }
}
