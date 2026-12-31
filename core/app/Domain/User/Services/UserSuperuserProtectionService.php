<?php

declare(strict_types=1);

namespace App\Domain\User\Services;

use App\Models\User;
use Illuminate\Validation\ValidationException;

/**
 * スーパーユーザの更新・破壊からの保護
 *
 * 名前・メール・パスワード等を含む更新は本人以外不可
 */
final class UserSuperuserProtectionService
{
    /**
     * 他者がスーパーユーザを更新しようとしていないか検証する
     *
     * @param  User $target 更新対象
     * @param  User $actor  操作者
     *
     * @throws ValidationException 本人以外がスーパーユーザを更新しようとした場合
     */
    public function assertActorMayUpdate(User $target, User $actor): void
    {
        if (! $target->isSuperuser()) {
            return;
        }

        if ($actor->id === $target->id) {
            return;
        }

        throw ValidationException::withMessages([
            'user' => [__('admin.ui.users.superuserUpdateForbidden')],
        ]);
    }
}
