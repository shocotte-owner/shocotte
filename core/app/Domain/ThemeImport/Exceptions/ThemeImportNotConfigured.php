<?php

declare(strict_types=1);

namespace App\Domain\ThemeImport\Exceptions;

use RuntimeException;

/**
 * テーマ取り込みの前提（web パス等）が満たされていない
 */
final class ThemeImportNotConfigured extends RuntimeException {}
