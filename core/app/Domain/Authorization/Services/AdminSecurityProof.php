<?php

declare(strict_types=1);

namespace App\Domain\Authorization\Services;

use App\Domain\Authorization\Enums\AdminAuthChallengeType;
use App\Models\AdminAuthChallenge;

/** 本人用の再認証を完了した要求の時刻と用途を検証する */
final class AdminSecurityProof
{
    /**
     * @param AdminAuthChallenge|null $challenge 現在のブラウザーに結び付いた要求
     */
    public function confirmed(?AdminAuthChallenge $challenge): bool
    {
        return $challenge !== null
            && $challenge->type === AdminAuthChallengeType::SecurityReauth
            && $challenge->consumed_at === null
            && $challenge->verified_at !== null
            && $challenge->verified_at->lessThanOrEqualTo(now())
            && $challenge->verified_at->greaterThan(now()->subSeconds((int) config('shocotte.admin_two_factor.proof_ttl_seconds')))
            && $challenge->expires_at !== null && $challenge->expires_at->greaterThan(now());
    }
}
