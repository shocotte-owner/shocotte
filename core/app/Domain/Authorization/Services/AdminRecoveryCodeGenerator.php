<?php

declare(strict_types=1);

namespace App\Domain\Authorization\Services;

/** 本人保管用の暗号学的乱数コードを生成する */
final class AdminRecoveryCodeGenerator
{
    /**
     * @return list<string>
     */
    public function generate(): array
    {
        $codes = [];
        for ($index = 0; $index < max(1, (int) config('shocotte.admin_two_factor.recovery_code_count')); $index++) {
            $codes[] = bin2hex(random_bytes(16));
        }

        return $codes;
    }
}
