<?php

declare(strict_types=1);

namespace App\Domain\Member\Actions;

use App\Domain\Member\Services\MemberEmailVerificationService;
use App\Models\User;

/**
 * 管理画面から会員メールを手動認証する
 */
final readonly class ManuallyVerifyMemberEmailAction
{
    /**
     * @param  MemberEmailVerificationService $verification メール確認
     */
    public function __construct(
        private MemberEmailVerificationService $verification,
    ) {}

    /**
     * @param  User $user 対象会員
     */
    public function execute(User $user): User
    {
        return $this->verification->verifyManually($user);
    }
}
