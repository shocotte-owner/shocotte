<?php

declare(strict_types=1);

namespace App\Domain\Member\Actions;

use App\Domain\Member\Services\MemberEmailVerificationService;
use App\Models\User;

/**
 * 署名付き確認リンクから会員メールを確認済みにする
 */
final readonly class VerifyMemberEmailAction
{
    /**
     * @param  MemberEmailVerificationService $verification メール確認
     */
    public function __construct(
        private MemberEmailVerificationService $verification,
    ) {}

    /**
     * @param  integer $id   ユーザー ID
     * @param  string  $hash Sha1(email)
     */
    public function execute(int $id, string $hash): User
    {
        return $this->verification->verifyFromSignedLink($id, $hash);
    }
}
