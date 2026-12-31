<?php

declare(strict_types=1);

namespace App\Domain\User\Services;

use App\Models\User;
use Illuminate\Validation\ValidationException;

/**
 * ログイン不可フラグの付与・解除の業務制約
 *
 * 会員・編集者対象はユーザー更新に到達した管理者なら変更可。
 * 管理者ロール（admin）対象はスーパーユーザのみ。
 * スーパーユーザ本人への付与は不可
 */
final class UserLoginDisableService
{
    /**
     * 更新時のログイン不可フラグ変更が許可されるか検証する
     *
     * @param  User  $target    更新対象
     * @param  mixed $requested 検証済み login_disabled
     * @param  User  $actor     操作者
     *
     * @throws ValidationException 操作者・対象の制約に違反した場合
     */
    public function assertUpdateAllowed(User $target, mixed $requested, User $actor): void
    {
        $next = $this->toBool($requested);
        $current = (bool) $target->login_disabled;

        if ($next === $current) {
            return;
        }

        if ($target->isSuperuser() && $next === true) {
            throw ValidationException::withMessages([
                'login_disabled' => [__('admin.ui.users.adminLoginDisableForbidden')],
            ]);
        }

        if ($this->requiresSuperuserActor($target) && ! $actor->isSuperuser()) {
            throw ValidationException::withMessages([
                'login_disabled' => [__('admin.ui.users.loginDisableAdminOnly')],
            ]);
        }
    }

    /**
     * スーパーユーザだけがフラグを変えられる対象か（管理者ロール）
     *
     * @param  User $target 更新対象
     */
    private function requiresSuperuserActor(User $target): bool
    {
        return $target->isAdminRole();
    }

    /**
     * @param  mixed $value 入力値
     */
    private function toBool(mixed $value): bool
    {
        return filter_var($value, FILTER_VALIDATE_BOOLEAN, FILTER_NULL_ON_FAILURE) ?? (bool) $value;
    }
}
