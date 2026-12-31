<?php

declare(strict_types=1);

namespace App\Domain\Member\Actions;

use App\Domain\ActivityLog\Services\ActivityLogWriteService;
use App\Domain\Member\Services\MemberPasswordService;
use App\Models\User;

/** 会員パスワード更新 */
final readonly class UpdateMemberPasswordAction
{
    /**
     * @param  MemberPasswordService   $password         パスワード操作
     * @param  ActivityLogWriteService $activityLogWrite 操作履歴書き込み
     */
    public function __construct(
        private MemberPasswordService $password,
        private ActivityLogWriteService $activityLogWrite,
    ) {}

    /**
     * @param  User   $user            対象ユーザ
     * @param  string $currentPassword 現在の平文パスワード
     * @param  string $plainPassword   平文パスワード
     */
    public function execute(
        User $user,
        string $currentPassword,
        string $plainPassword,
    ): User {
        $updated = $this->password->updateAuthenticated(
            $user,
            $currentPassword,
            $plainPassword,
        );
        $this->activityLogWrite->log('member.password.updated', $updated);

        return $updated;
    }
}
