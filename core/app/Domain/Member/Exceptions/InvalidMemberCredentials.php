<?php

declare(strict_types=1);

namespace App\Domain\Member\Exceptions;

use RuntimeException;

/**
 * 会員ログイン資格情報が一致しない
 */
final class InvalidMemberCredentials extends RuntimeException {}
