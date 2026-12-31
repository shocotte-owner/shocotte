<?php

declare(strict_types=1);

namespace App\Domain\Member\Actions;

use App\Domain\Member\Services\MemberPasswordResetService;

/**
 * 会員パスワード再設定メール送信
 */
final readonly class SendMemberPasswordResetAction
{
    /**
     * @param  MemberPasswordResetService $passwordReset パスワード再設定
     */
    public function __construct(
        private MemberPasswordResetService $passwordReset,
    ) {}

    /**
     * @param  string $email      メールアドレス
     * @param  string $mailLocale 文面 locale（訪問者 Cookie から解決した値）
     */
    public function execute(string $email, string $mailLocale): void
    {
        $this->passwordReset->sendResetLink($email, $mailLocale);
    }
}
