<?php

declare(strict_types=1);

namespace App\Domain\ThemeBuild\Exceptions;

use RuntimeException;

/**
 * テーマ反映が既に実行中
 */
final class ThemeReflectAlreadyRunning extends RuntimeException
{
    /**
     * @param string $messageKey Admin.php message key (without admin. prefix)
     */
    public function __construct(
        public readonly string $messageKey = 'ui.settings.themeReflect.alreadyRunning',
    ) {
        parent::__construct((string) trans('admin.'.$messageKey));
    }
}
