<?php

declare(strict_types=1);

namespace App\Domain\Member\Actions;

use App\Domain\Member\Services\MemberPasswordResetService;

/**
 * 会員パスワード再設定完了
 */
final readonly class CompleteMemberPasswordResetAction
{
    /**
     * @param  MemberPasswordResetService $passwordReset パスワード再設定
     */
    public function __construct(
        private MemberPasswordResetService $passwordReset,
    ) {}

    /**
     * @param  string $email                メールアドレス
     * @param  string $token                再設定トークン
     * @param  string $plainPassword        新しい平文パスワード
     * @param  string $passwordConfirmation 確認用パスワード
     */
    public function execute(
        string $email,
        string $token,
        string $plainPassword,
        string $passwordConfirmation,
    ): void {
        $this->passwordReset->reset(
            $email,
            $token,
            $plainPassword,
            $passwordConfirmation,
        );
    }
}
