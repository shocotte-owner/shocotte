<?php

declare(strict_types=1);

namespace App\Domain\Member\Exceptions;

use RuntimeException;

/**
 * 会員ログイン前にメールアドレス確認が必要
 */
final class MemberEmailVerificationRequired extends RuntimeException {}
