<?php

declare(strict_types=1);

namespace App\Domain\ThemeBuild\Enums;

/**
 * テーマ反映の起動契機
 */
enum ThemeReflectTrigger: string
{
    case Delete = 'delete';
    case Import = 'import';
    case Manual = 'manual';
}
