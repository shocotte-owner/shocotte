<?php

declare(strict_types=1);

namespace App\Domain\User\Services;

use Illuminate\Support\Str;

/**
 * ユーザー表示名（名前未設定時はメールのローカル部）
 */
final class UserDisplayName
{
    /**
     * 画面向け表示名を返す
     *
     * @param  string|null $name  登録名（null / 空白のみは未設定）
     * @param  string      $email メールアドレス
     */
    public static function label(?string $name, string $email): string
    {
        $trimmed = trim($name ?? '');
        if ($trimmed !== '') {
            return $trimmed;
        }

        $local = Str::before($email, '@');

        return $local !== '' ? $local : $email;
    }
}
