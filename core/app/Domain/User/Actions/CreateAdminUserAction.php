<?php

declare(strict_types=1);

namespace App\Domain\User\Actions;

use App\Domain\ActivityLog\Services\ActivityLogWriteService;
use App\Domain\User\Services\UserReadService;
use App\Domain\User\Services\UserRoleAssignmentService;
use App\Domain\User\Services\UserWriteService;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use Throwable;

/** 管理画面ユーザー新規作成 */
final readonly class CreateAdminUserAction
{
    /**
     * @param  UserWriteService          $userWrite          ユーザー書き込み
     * @param  UserReadService           $userRead           Resource 用読取
     * @param  UserRoleAssignmentService $userRoleAssignment ロール割当制約
     * @param  ActivityLogWriteService   $activityLogWrite   操作履歴書き込み
     */
    public function __construct(
        private UserWriteService $userWrite,
        private UserReadService $userRead,
        private UserRoleAssignmentService $userRoleAssignment,
        private ActivityLogWriteService $activityLogWrite,
    ) {}

    /**
     * @param  array<string, mixed> $attributes 検証済み属性（password は平文、role_id 必須）
     * @param  integer              $actorId    操作者ID
     *
     * @throws ValidationException カスタム role_id が rbac OFF などで受理できない場合
     * @throws Throwable           ユーザー作成transactionが失敗した場合
     */
    public function execute(array $attributes, int $actorId): User
    {
        if (array_key_exists('role_id', $attributes)) {
            $this->userRoleAssignment->assertRoleIdAssignable((int) $attributes['role_id']);
        }

        return DB::transaction(function () use ($attributes, $actorId): User {
            $user = $this->userWrite->create($attributes);
            $this->activityLogWrite->log('user.created', $user, actorId: $actorId);

            return $this->userRead->withAssignedRole($user);
        });
    }
}
