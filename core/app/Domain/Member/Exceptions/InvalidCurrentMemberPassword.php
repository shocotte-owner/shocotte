<?php

declare(strict_types=1);

namespace App\Domain\Member\Exceptions;

use RuntimeException;

/**
 * 現在の会員パスワードが一致しない
 */
final class InvalidCurrentMemberPassword extends RuntimeException {}
