<?php

declare(strict_types=1);

namespace App\Domain\Authorization\Enums;

/**
 * 管理セッションの完了証明に書く、実際に適用した追加認証条件
 *
 * 環境変数によるスーパーユーザの省略は TOTP 成功とは別の条件にする。
 */
enum AdminSessionAuthCondition: string
{
    case Totp = 'totp';
    case Email = 'email';
    case SuperuserEnvironment = 'superuser_env';
}
