<?php

declare(strict_types=1);

namespace App\Domain\ThemeBuild\Actions;

use App\Domain\ThemeBuild\Dto\ThemeReflectStatus;
use App\Domain\ThemeBuild\Enums\ThemeReflectTrigger;
use App\Domain\ThemeBuild\Exceptions\ThemeBuildNotConfigured;
use App\Domain\ThemeBuild\Exceptions\ThemeReflectAlreadyRunning;
use App\Domain\ThemeBuild\Services\ThemeReflectRequestService;

/**
 * テーマ反映の非同期起動（HTTP 入口）
 */
final readonly class RequestThemeReflectAction
{
    /**
     * @param ThemeReflectRequestService $requestService 反映起動
     */
    public function __construct(
        private ThemeReflectRequestService $requestService,
    ) {}

    /**
     * 反映を開始する
     *
     * @param ThemeReflectTrigger $trigger 起動契機
     *
     * @throws ThemeReflectAlreadyRunning 既に実行中.
     * @throws ThemeBuildNotConfigured     起動失敗.
     */
    public function execute(ThemeReflectTrigger $trigger): ThemeReflectStatus
    {
        return $this->requestService->request($trigger);
    }
}
