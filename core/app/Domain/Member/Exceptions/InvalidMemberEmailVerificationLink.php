<?php

declare(strict_types=1);

namespace App\Domain\Member\Exceptions;

use RuntimeException;

/**
 * 会員メール確認リンクが無効
 */
final class InvalidMemberEmailVerificationLink extends RuntimeException {}
