<?php

declare(strict_types=1);

namespace App\Domain\Member\Exceptions;

use RuntimeException;

/**
 * 会員以外へのメール確認操作
 */
final class MemberEmailVerificationForbidden extends RuntimeException {}
