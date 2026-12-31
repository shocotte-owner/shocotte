<?php

declare(strict_types=1);

namespace App\Domain\Member\Services;

use App\Domain\Member\Exceptions\InvalidCurrentMemberPassword;
use App\Models\User;
use Illuminate\Support\Facades\Hash;

/**
 * 会員パスワードの永続化
 */
final class MemberPasswordService
{
    /**
     * 現在のパスワードを検証して新しいパスワードへ更新する
     *
     * @param  User   $user            対象会員
     * @param  string $currentPassword 現在の平文パスワード
     * @param  string $newPassword     新しい平文パスワード
     *
     * @throws InvalidCurrentMemberPassword 現在のパスワードが一致しない場合.
     */
    public function updateAuthenticated(
        User $user,
        string $currentPassword,
        string $newPassword,
    ): User {
        if (! Hash::check($currentPassword, $user->password)) {
            throw new InvalidCurrentMemberPassword;
        }

        return $this->update($user, $newPassword);
    }

    /**
     * 平文パスワードをハッシュ化して更新する
     *
     * @param  User   $user          対象会員
     * @param  string $plainPassword 平文パスワード
     */
    public function update(User $user, string $plainPassword): User
    {
        $user->update([
            'password' => Hash::make($plainPassword),
        ]);

        return $user;
    }
}
