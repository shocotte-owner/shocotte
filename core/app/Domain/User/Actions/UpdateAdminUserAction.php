<?php

declare(strict_types=1);

namespace App\Domain\User\Actions;

use App\Domain\ActivityLog\Services\ActivityLogWriteService;
use App\Domain\User\Services\UserLoginDisableService;
use App\Domain\User\Services\UserPasswordChangeService;
use App\Domain\User\Services\UserReadService;
use App\Domain\User\Services\UserRoleAssignmentService;
use App\Domain\User\Services\UserSuperuserProtectionService;
use App\Domain\User\Services\UserWriteService;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use Throwable;

/** 管理画面ユーザー更新 */
final readonly class UpdateAdminUserAction
{
    /**
     * @param  UserWriteService               $userWrite               ユーザー書き込み
     * @param  UserReadService                $userRead                Resource 用読取
     * @param  UserSuperuserProtectionService $userSuperuserProtection スーパーユーザ保護
     * @param  UserRoleAssignmentService      $userRoleAssignment      ロール割当制約
     * @param  UserLoginDisableService        $userLoginDisable        ログイン不可フラグ制約
     * @param  UserPasswordChangeService      $userPasswordChange      パスワード変更制約
     * @param  ActivityLogWriteService        $activityLogWrite        操作履歴書き込み
     */
    public function __construct(
        private UserWriteService $userWrite,
        private UserReadService $userRead,
        private UserSuperuserProtectionService $userSuperuserProtection,
        private UserRoleAssignmentService $userRoleAssignment,
        private UserLoginDisableService $userLoginDisable,
        private UserPasswordChangeService $userPasswordChange,
        private ActivityLogWriteService $activityLogWrite,
    ) {}

    /**
     * @param  User                 $user       対象ユーザ
     * @param  array<string, mixed> $attributes 検証済み属性（password は平文または未指定）
     * @param  User                 $actor      操作者
     *
     * @throws ValidationException スーパーユーザ保護・ロール・ログイン不可・パスワードなど業務制約に違反した場合
     * @throws Throwable           ユーザー更新transactionが失敗した場合
     */
    public function execute(User $user, array $attributes, User $actor): User
    {
        unset($attributes['is_superuser']);

        $this->userSuperuserProtection->assertActorMayUpdate($user, $actor);

        if (array_key_exists('role_id', $attributes)) {
            $this->userRoleAssignment->assertUpdateAllowed($user, (int) $attributes['role_id']);
        }

        if (array_key_exists('login_disabled', $attributes)) {
            $this->userLoginDisable->assertUpdateAllowed(
                $user,
                $attributes['login_disabled'],
                $actor,
            );
        }

        if (array_key_exists('password', $attributes)) {
            $this->userPasswordChange->assertUpdateAllowed(
                $user,
                $attributes['password'],
                $actor,
            );
        }

        return DB::transaction(function () use ($user, $attributes, $actor): User {
            $updated = $this->userWrite->update($user, $attributes);
            $this->activityLogWrite->log('user.updated', $updated, actorId: $actor->id);

            return $this->userRead->withAssignedRole($updated);
        });
    }
}
