<?php

declare(strict_types=1);

namespace App\Domain\ThemeRegistry\Exceptions;

use RuntimeException;

/**
 * テーマ registry 参照に必要な web パスが未設定
 */
final class ThemeRegistryNotConfigured extends RuntimeException {}
