<?php

declare(strict_types=1);

namespace App\Domain\ThemeBuild\Services;

use App\Domain\ThemeBuild\Dto\PreparedThemeBuild;
use Illuminate\Support\Str;
use RuntimeException;
use Symfony\Component\Process\Exception\ProcessTimedOutException;
use Symfony\Component\Process\Process;

/**
 * 呼出元が管理する作業コピーで本番ビルド・成果物・生成 CSS を検証する
 */
final readonly class ThemeBuildValidationService
{
    /**
     * @param ThemeBuildArtifactService $artifacts 成果物の確認
     */
    public function __construct(private ThemeBuildArtifactService $artifacts) {}

    /**
     * 公開反映と取込候補に同じビルド・検証条件を適用する
     *
     * @param string $workspace 呼出元が作成した作業コピー
     * @return PreparedThemeBuild 検証結果（失敗時の削除は呼出元が行う）
     *
     * @throws RuntimeException ビルド成功時の成果物がない場合
     */
    public function validate(string $workspace): PreparedThemeBuild
    {
        $timeout = (int) config('shocotte.theme.build_timeout_seconds', 900);
        $command = (string) config('shocotte.theme.build_command', 'npm run build');
        $build = Process::fromShellCommandline($command, $workspace, [
            'SHOCOTTE_THEME_BUILD_ROOT' => $workspace,
            'NEXT_TELEMETRY_DISABLED' => '1',
        ], null, $timeout);
        $output = '';

        try {
            $build->run();
            $output = $build->getOutput().$build->getErrorOutput();
            if (! $build->isSuccessful()) {
                return new PreparedThemeBuild(false, $build->getExitCode() ?? 1, Str::substr($output, -8000), null);
            }

            $this->artifacts->buildId($workspace);
            $remaining = $timeout > 0
                ? max(0.1, $timeout - (microtime(true) - $build->getStartTime()))
                : null;
            $verify = new Process([
                'node', $workspace.'/node_modules/tsx/dist/cli.mjs',
                $workspace.'/scripts/verify-theme-built-css.ts',
            ], $workspace, null, null, $remaining);
            $verify->run();
            $output .= "\n".$verify->getOutput().$verify->getErrorOutput();

            return new PreparedThemeBuild(
                $verify->isSuccessful(),
                $verify->getExitCode() ?? 1,
                Str::substr($output, -8000),
                $verify->isSuccessful() ? $workspace : null,
            );
        } catch (ProcessTimedOutException $exception) {
            $output .= $exception->getProcess()->getOutput().$exception->getProcess()->getErrorOutput();

            return new PreparedThemeBuild(false, 124, Str::substr($output."\n".$exception->getMessage(), -8000), null);
        }
    }
}
