<?php

declare(strict_types=1);

namespace App\Domain\User\Services;

use App\Models\User;
use Illuminate\Validation\ValidationException;

/**
 * 管理画面からのパスワード変更制約
 *
 * スーパーユーザのパスワードは本人以外が変更できない
 */
final class UserPasswordChangeService
{
    /**
     * 更新時のパスワード変更が許可されるか検証する
     *
     * @param  User  $target   更新対象
     * @param  mixed $password 検証済み password（平文または未指定）
     * @param  User  $actor    操作者
     *
     * @throws ValidationException スーパーユーザのパスワードを他人が変えようとした場合
     */
    public function assertUpdateAllowed(User $target, mixed $password, User $actor): void
    {
        if (! is_string($password) || $password === '') {
            return;
        }

        if (! $target->isSuperuser()) {
            return;
        }

        if ($actor->id === $target->id) {
            return;
        }

        throw ValidationException::withMessages([
            'password' => [__('admin.ui.users.superuserPasswordChangeForbidden')],
        ]);
    }
}
