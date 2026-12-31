<?php

declare(strict_types=1);

namespace App\Domain\Member\Exceptions;

use RuntimeException;

/**
 * 会員パスワード再設定リンクが無効または期限切れ
 */
final class InvalidMemberPasswordReset extends RuntimeException {}
