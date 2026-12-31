<?php

declare(strict_types=1);

namespace App\Domain\ThemeImport\Exceptions;

use RuntimeException;

/**
 * TOP レイアウト アーカイブに書けない（未知 type など）
 */
final class InvalidThemeTopLayoutArchive extends RuntimeException
{
    /**
     * @param list<string> $errors 検証エラー
     */
    public function __construct(
        public readonly array $errors,
    ) {
        parent::__construct(implode("\n", $errors));
    }
}
