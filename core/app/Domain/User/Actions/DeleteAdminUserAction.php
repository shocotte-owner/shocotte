<?php

declare(strict_types=1);

namespace App\Domain\User\Actions;

use App\Domain\ActivityLog\Services\ActivityLogWriteService;
use App\Domain\User\Services\UserDeletionService;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use Throwable;

/** 管理画面ユーザー削除（マスク前に操作履歴を記録） */
final readonly class DeleteAdminUserAction
{
    /**
     * @param  UserDeletionService     $userDeletion     ユーザー無効化
     * @param  ActivityLogWriteService $activityLogWrite 操作履歴書き込み
     */
    public function __construct(
        private UserDeletionService $userDeletion,
        private ActivityLogWriteService $activityLogWrite,
    ) {}

    /**
     * @param  User    $user    対象ユーザ
     * @param  integer $actorId 操作者ID
     *
     * @throws ValidationException スーパーユーザ削除または自身削除の場合
     * @throws Throwable           ユーザー削除transactionが失敗した場合
     */
    public function execute(User $user, int $actorId): void
    {
        if ($user->isSuperuser()) {
            throw ValidationException::withMessages([
                'user' => [__('admin.ui.users.adminDeleteForbidden')],
            ]);
        }

        if ($user->id === $actorId) {
            throw ValidationException::withMessages([
                'user' => [__('admin.ui.users.selfDeleteForbidden')],
            ]);
        }

        DB::transaction(function () use ($user, $actorId): void {
            $this->activityLogWrite->log('user.deleted', $user, actorId: $actorId);
            $this->userDeletion->deactivate($user);
        });
    }
}
