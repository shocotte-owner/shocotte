<?php

declare(strict_types=1);

namespace App\Domain\Member\Builders;

use App\Models\User;
use Illuminate\Support\Facades\URL;

/**
 * 会員メールアドレス確認リンク URL（署名付き・公開オリジン経由）
 *
 * 署名はホスト非依存（relative）。メール上のリンクは SHOCOTTE_FRONT_URL 経由で
 * Next が /api をコアへプロキシする同一オリジン運用に合わせる
 */
final class MemberEmailVerificationUrl
{
    /**
     * 一時署名付き確認 URL を組み立てる
     *
     * @param  User $user 対象ユーザー
     */
    public static function for(User $user): string
    {
        $minutes = (int) config('auth.verification.expire', 60);
        $relative = URL::temporarySignedRoute(
            'member.verification.verify',
            now()->addMinutes($minutes > 0 ? $minutes : 60),
            [
                'id' => $user->getKey(),
                'hash' => sha1($user->getEmailForVerification()),
            ],
            absolute: false,
        );

        $front = rtrim((string) config('shocotte.front_url', 'http://127.0.0.1:3000'), '/');

        return $front.$relative;
    }
}
