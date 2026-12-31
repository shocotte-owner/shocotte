<?php

declare(strict_types=1);

namespace App\Domain\Member\Exceptions;

use RuntimeException;

/**
 * 会員登録に必要な規約同意が不足している
 */
final class MemberRegistrationLegalConsentRequired extends RuntimeException
{
    /**
     * @param  list<string> $missingFields 未同意の入力キー
     */
    public function __construct(public readonly array $missingFields)
    {
        parent::__construct('Member registration legal consent is required.');
    }
}
