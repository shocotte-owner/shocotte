<?php

declare(strict_types=1);

namespace App\Domain\Authorization\Enums;

/**
 * サイト全体で選ぶ管理二段階認証の方式
 */
enum AdminTwoFactorMethod: string
{
    case Totp = 'totp';
    case Email = 'email';
}
