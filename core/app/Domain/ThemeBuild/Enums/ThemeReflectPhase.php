<?php

declare(strict_types=1);

namespace App\Domain\ThemeBuild\Enums;

/**
 * テーマ反映の進行状態
 */
enum ThemeReflectPhase: string
{
    case Idle = 'idle';
    case Running = 'running';
    case Success = 'success';
    case Failed = 'failed';
}
