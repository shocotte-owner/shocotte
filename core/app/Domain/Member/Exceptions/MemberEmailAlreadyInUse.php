<?php

declare(strict_types=1);

namespace App\Domain\Member\Exceptions;

use RuntimeException;

/**
 * 会員メールアドレスが既に使用されている
 */
final class MemberEmailAlreadyInUse extends RuntimeException {}
