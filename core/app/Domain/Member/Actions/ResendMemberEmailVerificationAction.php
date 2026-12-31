<?php

declare(strict_types=1);

namespace App\Domain\Member\Actions;

use App\Domain\Member\Services\MemberEmailVerificationNotificationService;

/**
 * 会員メール確認通知の再送（列挙抑止のため常に成功扱い）
 */
final readonly class ResendMemberEmailVerificationAction
{
    /**
     * @param  MemberEmailVerificationNotificationService $notification 確認通知
     */
    public function __construct(
        private MemberEmailVerificationNotificationService $notification,
    ) {}

    /**
     * @param  string $email      宛先メール
     * @param  string $mailLocale 文面 locale（訪問者 Cookie から解決した値）
     */
    public function execute(string $email, string $mailLocale): void
    {
        $this->notification->resendToUnverifiedMember($email, $mailLocale);
    }
}
