<?php

declare(strict_types=1);

namespace App\Domain\ThemeBuild\Actions;

use App\Domain\ThemeBuild\Dto\ThemeReflectStatus;
use App\Domain\ThemeBuild\Services\ThemeReflectStateService;

/**
 * テーマ反映状態の取得
 */
final readonly class GetThemeReflectStatusAction
{
    /**
     * @param  ThemeReflectStateService $state 反映状態
     */
    public function __construct(private ThemeReflectStateService $state) {}

    /** 現在の反映状態を返す */
    public function execute(): ThemeReflectStatus
    {
        return $this->state->current();
    }
}
