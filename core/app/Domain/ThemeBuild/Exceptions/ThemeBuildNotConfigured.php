<?php

declare(strict_types=1);

namespace App\Domain\ThemeBuild\Exceptions;

use RuntimeException;
use Throwable;

/**
 * web パス未設定など、テーマビルドを実行できない
 */
final class ThemeBuildNotConfigured extends RuntimeException
{
    /**
     * @param string         $messageKey Admin.php key (without admin. prefix)
     * @param Throwable|null $previous   Previous exception
     */
    public function __construct(
        public readonly string $messageKey,
        ?Throwable $previous = null,
    ) {
        parent::__construct((string) trans('admin.'.$messageKey), 0, $previous);
    }
}
