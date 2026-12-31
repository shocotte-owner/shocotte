<?php

declare(strict_types=1);

namespace App\Domain\Member\Exceptions;

use RuntimeException;

/**
 * 会員ログインの試行回数が上限を超えた
 */
final class MemberLoginThrottled extends RuntimeException
{
    /**
     * @param  integer $retryAfterSeconds 再試行できるまでの秒数
     */
    public function __construct(public readonly int $retryAfterSeconds)
    {
        parent::__construct();
    }
}
