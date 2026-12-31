<?php

declare(strict_types=1);

namespace App\Domain\Member\Exceptions;

use RuntimeException;

/**
 * 規約再同意を記録できない状態
 */
final class MemberRegistrationLegalConsentUnavailable extends RuntimeException {}
