<?php

declare(strict_types=1);

namespace App\Domain\Member\Exceptions;

use RuntimeException;

/**
 * 会員アカウントがログイン不可になっている
 */
final class MemberLoginDisabled extends RuntimeException {}
