<?php

declare(strict_types=1);

namespace App\Domain\ThemeRegistry\Exceptions;

use RuntimeException;

/**
 * 削除禁止の登録済みテーマ（default 等）
 */
final class RegisteredThemeDeletionForbidden extends RuntimeException {}
