<?php

declare(strict_types=1);

namespace App\Domain\ThemeBuild\Services;

use App\Domain\ThemeBuild\Dto\ThemeReflectStatus;
use App\Domain\ThemeBuild\Enums\ThemeReflectFailedStep;
use App\Domain\ThemeBuild\Enums\ThemeReflectPhase;
use App\Domain\ThemeBuild\Enums\ThemeReflectTrigger;
use App\Domain\ThemeBuild\Exceptions\ThemeBuildNotConfigured;
use App\Domain\ThemeBuild\Exceptions\ThemeReflectAlreadyRunning;
use RuntimeException;

/**
 * テーマ反映の非同期起動（状態 begin + プロセス起動）
 */
final readonly class ThemeReflectRequestService
{
    /**
     * @param ThemeReflectStateService    $state    反映状態
     * @param ThemeReflectLauncherService $launcher プロセス起動
     */
    public function __construct(
        private ThemeReflectStateService $state,
        private ThemeReflectLauncherService $launcher,
    ) {}

    /**
     * 反映を開始する
     *
     * @param ThemeReflectTrigger $trigger 起動契機
     *
     * @throws ThemeReflectAlreadyRunning 既に実行中.
     * @throws ThemeBuildNotConfigured     起動失敗.
     */
    public function request(ThemeReflectTrigger $trigger): ThemeReflectStatus
    {
        $this->state->begin($trigger);

        try {
            $this->launcher->launch($trigger);
        } catch (RuntimeException $exception) {
            $this->state->markFailed(
                $trigger,
                ThemeReflectFailedStep::Build,
                'ui.settings.themeReflect.failedLaunch',
                $exception->getMessage(),
            );

            throw new ThemeBuildNotConfigured(
                'ui.settings.themeReflect.failedLaunch',
                previous: $exception,
            );
        }

        $status = $this->state->current();
        if (
            $trigger === ThemeReflectTrigger::Manual
            && $status->phase === ThemeReflectPhase::Failed
        ) {
            throw new ThemeBuildNotConfigured(
                'ui.settings.themeBuild.failed',
            );
        }

        return $status;
    }
}
