<?php

declare(strict_types=1);

namespace App\Domain\ThemeRegistry\Exceptions;

use RuntimeException;

/**
 * 登録済みテーマが存在しない
 */
final class RegisteredThemeNotFound extends RuntimeException {}
