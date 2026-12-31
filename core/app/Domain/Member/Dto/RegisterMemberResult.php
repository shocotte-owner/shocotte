<?php

declare(strict_types=1);

namespace App\Domain\Member\Dto;

use App\Models\User;

/**
 * 会員登録結果
 */
final readonly class RegisterMemberResult
{
    /**
     * @param  User                     $user                      登録会員
     * @param  boolean                  $emailVerificationRequired メール確認が必要か
     * @param  MemberProfileResult|null $profile                   自動ログイン時のプロフィール
     */
    public function __construct(
        public User $user,
        public bool $emailVerificationRequired,
        public ?MemberProfileResult $profile,
    ) {}
}
