<?php

declare(strict_types=1);

namespace App\Domain\Member\Exceptions;

use RuntimeException;

/**
 * 対象会員が存在しない、または会員操作の対象外
 */
final class MemberNotFound extends RuntimeException {}
