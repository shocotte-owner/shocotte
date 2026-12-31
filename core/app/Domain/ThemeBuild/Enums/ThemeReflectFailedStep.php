<?php

declare(strict_types=1);

namespace App\Domain\ThemeBuild\Enums;

/**
 * テーマ反映失敗時の段階
 */
enum ThemeReflectFailedStep: string
{
    case Build = 'build';
    case Switch = 'switch';
    case Restart = 'restart';
}
