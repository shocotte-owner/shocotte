<?php

declare(strict_types=1);

namespace App\Domain\Authorization\Enums;

/**
 * 管理ログインの同時セッション方針（.env。管理画面からは変えない）
 */
enum AdminSingleSessionPolicy: string
{
    case InvalidatePrevious = 'invalidate_previous';
    case RejectNew = 'reject_new';

    /**
     * 設定値を読む。不明な値は以前のセッションを切る側にする
     */
    public static function fromConfig(): self
    {
        return self::tryFrom((string) config('shocotte.admin_single_session_policy'))
            ?? self::InvalidatePrevious;
    }
}
