<?php

declare(strict_types=1);

namespace App\Domain\Authorization\Enums;

/**
 * admin_auth_challenges.type
 *
 * ログイン要求と、スーパーユーザが発行する復旧要求は種別で分ける。
 */
enum AdminAuthChallengeType: string
{
    /** パスワード確認後の追加認証 */
    case Login = 'login';

    /** TOTP 登録準備。pending_secret は確認前だけ持つ */
    case TotpEnrollment = 'totp_enrollment';

    /** 初回 TOTP 登録の前に行う、登録メールへの本人確認 */
    case EnrollmentEmail = 'enrollment_email';

    /** スーパーユーザが発行する単回復旧コード */
    case Recovery = 'recovery';

    /** 認証設定を変える前の、現在の追加認証の再確認 */
    case SettingsReauth = 'settings_reauth';

    /** 変更先の方式を、設定保存前に確認する */
    case SettingsDestination = 'settings_destination';

    /** 本人用セキュリティ操作の再認証 */
    case SecurityReauth = 'security_reauth';

    /** 本人用の TOTP 再登録 */
    case SecurityEnrollment = 'security_enrollment';

    /** 本人用の登録メール受信確認 */
    case SecurityEmail = 'security_email';
}
