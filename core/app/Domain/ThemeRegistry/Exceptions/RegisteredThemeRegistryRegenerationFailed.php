<?php

declare(strict_types=1);

namespace App\Domain\ThemeRegistry\Exceptions;

use RuntimeException;

/**
 * テーマ削除後の registry 再生成に失敗した
 */
final class RegisteredThemeRegistryRegenerationFailed extends RuntimeException {}
