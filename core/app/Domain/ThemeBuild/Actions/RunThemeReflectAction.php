<?php

declare(strict_types=1);

namespace App\Domain\ThemeBuild\Actions;

use App\Domain\ThemeBuild\Dto\PreparedThemeBuild;
use App\Domain\ThemeBuild\Dto\ThemeBuildResult;
use App\Domain\ThemeBuild\Enums\ThemeReflectFailedStep;
use App\Domain\ThemeBuild\Enums\ThemeReflectTrigger;
use App\Domain\ThemeBuild\Exceptions\ThemeBuildNotConfigured;
use App\Domain\ThemeBuild\Services\CmsHtmlCssSourceService;
use App\Domain\ThemeBuild\Services\ThemeBuildPreparationService;
use App\Domain\ThemeBuild\Services\ThemeBuildService;
use App\Domain\ThemeBuild\Services\ThemeBuildWorkspaceService;
use App\Domain\ThemeBuild\Services\ThemePublicReleaseService;
use App\Domain\ThemeBuild\Services\ThemeReflectStateService;
use App\Support\ThemeWebPath;
use Throwable;

/**
 * テーマ反映の実行本体（Artisan から呼ぶ）
 */
final readonly class RunThemeReflectAction
{
    /**
     * @param ThemeBuildService            $build       開発用コマンド
     * @param ThemeBuildPreparationService $preparation 分離ビルドと検証
     * @param ThemePublicReleaseService    $release     公開切替と復旧
     * @param ThemeBuildWorkspaceService   $workspaces  失敗した作業コピーの破棄
     * @param ThemeReflectStateService     $state       反映状態
     * @param CmsHtmlCssSourceService      $cssSource   管理 HTML の CSS ソース
     */
    public function __construct(
        private ThemeBuildService $build,
        private ThemeBuildPreparationService $preparation,
        private ThemePublicReleaseService $release,
        private ThemeBuildWorkspaceService $workspaces,
        private ThemeReflectStateService $state,
        private CmsHtmlCssSourceService $cssSource,
    ) {}

    /**
     * ビルドと公開切替を実行し状態を更新する
     *
     * @param ThemeReflectTrigger $trigger 起動契機
     *
     * @throws ThemeBuildNotConfigured|Throwable Web path 未設定等.
     */
    public function execute(ThemeReflectTrigger $trigger): ThemeBuildResult
    {
        $prepared = null;

        try {
            $this->cssSource->syncFromCurrentSettings();
            $result = $this->executeBuild($prepared);
        } catch (ThemeBuildNotConfigured $exception) {
            $this->discardPrepared($prepared);
            $this->state->markFailed(
                $trigger,
                ThemeReflectFailedStep::Build,
                'ui.settings.themeReflect.failedBuild',
                $exception->getMessage(),
            );

            throw $exception;
        } catch (Throwable $exception) {
            $this->discardPrepared($prepared);
            $this->state->markFailed(
                $trigger,
                ThemeReflectFailedStep::Build,
                'ui.settings.themeReflect.failedBuild',
                $exception->getMessage(),
            );

            throw $exception;
        }

        if (! $result->success) {
            $this->state->markFailed(
                $trigger,
                $result->failedStep ?? ThemeReflectFailedStep::Build,
                $this->failureMessageKey($result->failedStep),
                $result->output,
            );

            return $result;
        }

        $restartRequired = trim((string) config('shocotte.theme.restart_command', '')) !== '';
        if ($restartRequired && ! $result->restarted) {
            $this->state->markFailed(
                $trigger,
                ThemeReflectFailedStep::Restart,
                'ui.settings.themeReflect.failedRestart',
                $result->output,
            );

            return $result;
        }

        $this->state->markSuccess($trigger, $result->output);

        return $result;
    }

    /**
     * 本番ビルドは分離検証のあと公開を切り替え、開発用コマンドは稼働中のソースで実行する
     *
     * @param PreparedThemeBuild|null $prepared 成功時の作業コピー。失敗時の破棄に使う
     */
    private function executeBuild(?PreparedThemeBuild &$prepared): ThemeBuildResult
    {
        $command = (string) config('shocotte.theme.build_command', 'npm run build');
        if (! $this->build->publishesNextArtifact($command)) {
            return $this->build->run();
        }

        $prepared = $this->preparation->prepare();
        if (! $prepared->success) {
            return new ThemeBuildResult(
                false,
                $prepared->exitCode,
                $prepared->output,
                false,
                null,
                ThemeReflectFailedStep::Build,
            );
        }

        return $this->release->publish($prepared);
    }

    /**
     * 失敗段階に対応する運用者向けの文言キーを返す
     *
     * @param ThemeReflectFailedStep|null $failedStep 失敗段階
     */
    private function failureMessageKey(?ThemeReflectFailedStep $failedStep): string
    {
        return match ($failedStep) {
            ThemeReflectFailedStep::Switch => 'ui.settings.themeReflect.failedSwitch',
            ThemeReflectFailedStep::Restart => 'ui.settings.themeReflect.failedRestart',
            default => 'ui.settings.themeReflect.failedBuild',
        };
    }

    /**
     * 公開切替前に残った作業コピーだけを破棄する
     *
     * @param PreparedThemeBuild|null $prepared 分離ビルドの結果
     */
    private function discardPrepared(?PreparedThemeBuild $prepared): void
    {
        if ($prepared?->workspacePath === null || ! is_dir($prepared->workspacePath)) {
            return;
        }

        $webPath = ThemeWebPath::resolve();
        if ($webPath === '') {
            return;
        }

        $this->workspaces->discard($webPath, $prepared->workspacePath);
    }
}
