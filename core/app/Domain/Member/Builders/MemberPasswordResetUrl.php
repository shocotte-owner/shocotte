<?php

declare(strict_types=1);

namespace App\Domain\Member\Builders;

use App\Models\User;

/**
 * 会員パスワード再設定リンク URL
 */
final class MemberPasswordResetUrl
{
    /**
     * フロントの再設定ページ URL を組み立てる
     *
     * @param  User   $user  対象ユーザー
     * @param  string $token リセットトークン
     */
    public static function for(User $user, string $token): string
    {
        $front = rtrim((string) config('shocotte.front_url', 'http://127.0.0.1:3000'), '/');

        return $front.'/member/reset-password?'.http_build_query([
            'token' => $token,
            'email' => $user->getEmailForPasswordReset(),
        ]);
    }
}
