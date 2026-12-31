<?php

declare(strict_types=1);

namespace App\Domain\User\Services;

use App\Enums\RoleSlug;
use App\Models\Role;
use App\Models\User;
use App\Support\Modules;
use Illuminate\Validation\ValidationException;

/**
 * ユーザーへの roles.id 割当の業務制約（本体の users.role_id）
 *
 * 会員（customer）は会員以外へ変更できない。
 * 管理ユーザー（admin／editor）は更新で会員へ変更できない。
 * スーパーユーザ（is_superuser）は他ロールへ変更できない。
 * カスタム roles 行はオプションモジュール rbac が有効なときだけ受理する
 */
final class UserRoleAssignmentService
{
    /**
     * @param  Modules $modules 有効モジュール判定
     */
    public function __construct(
        private Modules $modules,
    ) {}

    /**
     * 作成・更新で指定する role_id が割当候補として許されるか検証する
     *
     * @param  integer $roleId 対象の roles.id
     * @return Role    解決済みロール
     *
     * @throws ValidationException ロールが無い、または rbac OFF でカスタムを指定した場合
     */
    public function assertRoleIdAssignable(int $roleId): Role
    {
        $role = Role::query()->find($roleId);
        if ($role === null) {
            throw ValidationException::withMessages([
                'role_id' => [__('validation.exists', ['attribute' => 'roleId'])],
            ]);
        }

        if (RoleSlug::tryFrom($role->slug) !== null) {
            return $role;
        }

        if (! $this->modules->enabled('rbac')) {
            throw ValidationException::withMessages([
                'role_id' => [__('validation.exists', ['attribute' => 'roleId'])],
            ]);
        }

        return $role;
    }

    /**
     * 更新時のロール変更が許可されるか検証する
     *
     * @param  User    $user   更新対象
     * @param  integer $roleId 検証済み roles.id
     *
     * @throws ValidationException 固定ロールを他ロールへ変えようとした場合
     */
    public function assertUpdateAllowed(User $user, int $roleId): void
    {
        $role = $this->assertRoleIdAssignable($roleId);
        $requested = RoleSlug::tryFrom($role->slug);

        if ($requested === null) {
            $this->assertCustomAssignAllowed($user);

            return;
        }

        if ($user->isSuperuser()) {
            if ($requested === RoleSlug::Admin) {
                return;
            }

            throw ValidationException::withMessages([
                'role_id' => [__('admin.ui.users.adminRoleImmutable')],
            ]);
        }

        if ($user->isCustomer()) {
            if ($requested === RoleSlug::Customer) {
                return;
            }

            throw ValidationException::withMessages([
                'role_id' => [__('admin.ui.users.memberRoleImmutable')],
            ]);
        }

        if ($requested === RoleSlug::Customer) {
            throw ValidationException::withMessages([
                'role_id' => [__('admin.ui.users.backendRoleCannotBecomeMember')],
            ]);
        }
    }

    /**
     * カスタム行への変更が CMS 基本の固定ロール制約に反しないか見る
     *
     * @param  User $user 対象ユーザ
     *
     * @throws ValidationException 会員またはスーパーユーザを他ロールへ変えようとした場合
     */
    private function assertCustomAssignAllowed(User $user): void
    {
        if ($user->isSuperuser()) {
            throw ValidationException::withMessages([
                'role_id' => [__('admin.ui.users.adminRoleImmutable')],
            ]);
        }

        if ($user->isCustomer()) {
            throw ValidationException::withMessages([
                'role_id' => [__('admin.ui.users.memberRoleImmutable')],
            ]);
        }
    }
}
