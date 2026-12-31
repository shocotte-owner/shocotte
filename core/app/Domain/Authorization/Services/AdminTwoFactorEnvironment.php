<?php

declare(strict_types=1);

namespace App\Domain\Authorization\Services;

/**
 * スーパーユーザ本人の二段階認証を環境変数で省略するか
 *
 * リクエスト中は config だけを読む。env の解釈は設定読み込み時に行う。
 */
final class AdminTwoFactorEnvironment
{
    /**
     * true / 1 だけを省略とする。それ以外は省略しない
     *
     * @param  mixed $raw 環境変数の生値
     */
    public static function boolFromRaw(mixed $raw): bool
    {
        if (is_bool($raw)) {
            return $raw;
        }

        if (is_int($raw)) {
            return $raw === 1;
        }

        if (! is_string($raw)) {
            return false;
        }

        return match (strtolower(trim($raw))) {
            '1', 'true' => true,
            default => false,
        };
    }

    /** 環境変数がスーパーユーザ本人の追加認証省略を許しているか */
    public function superuserDisabled(): bool
    {
        return (bool) config('shocotte.admin_two_factor.superuser_disabled');
    }
}
