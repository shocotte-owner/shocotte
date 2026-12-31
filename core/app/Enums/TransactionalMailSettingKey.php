<?php

declare(strict_types=1);

namespace App\Enums;

use App\Support\SiteSettings;

/**
 * トランザクションメール文面の site_settings キー（config/shocotte.php と一致）
 */
enum TransactionalMailSettingKey: string
{
    case AccentColor = 'mail_accent_color';
    case SharedFooterHtml = 'transactional_mail_footer_html';

    case PasswordResetSubject = 'member_password_reset_email_subject';
    case PasswordResetIntroHtml = 'member_password_reset_email_intro_html';
    case PasswordResetActionLabel = 'member_password_reset_email_action_label';
    case PasswordResetFooterHtml = 'member_password_reset_email_footer_html';

    case FormConfirmationSubject = 'form_confirmation_email_subject';
    case FormConfirmationIntroHtml = 'form_confirmation_email_intro_html';
    case FormConfirmationFooterHtml = 'form_confirmation_email_footer_html';

    case VerifyEmailSubject = 'member_verify_email_subject';
    case VerifyEmailIntroHtml = 'member_verify_email_intro_html';
    case VerifyEmailActionLabel = 'member_verify_email_action_label';
    case VerifyEmailFooterHtml = 'member_verify_email_footer_html';

    case WithdrawalSubject = 'member_withdrawal_email_subject';
    case WithdrawalIntroHtml = 'member_withdrawal_email_intro_html';
    case WithdrawalFooterHtml = 'member_withdrawal_email_footer_html';

    /**
     * HTML 本文系キー
     *
     * @return list<self>
     */
    public static function htmlBodies(): array
    {
        return [
            self::SharedFooterHtml,
            self::PasswordResetIntroHtml,
            self::PasswordResetFooterHtml,
            self::FormConfirmationIntroHtml,
            self::FormConfirmationFooterHtml,
            self::VerifyEmailIntroHtml,
            self::VerifyEmailFooterHtml,
            self::WithdrawalIntroHtml,
            self::WithdrawalFooterHtml,
        ];
    }

    /**
     * 件名・ボタン文言など短いテキスト
     *
     * @return list<self>
     */
    public static function shortTexts(): array
    {
        return [
            self::PasswordResetSubject,
            self::PasswordResetActionLabel,
            self::FormConfirmationSubject,
            self::VerifyEmailSubject,
            self::VerifyEmailActionLabel,
            self::WithdrawalSubject,
        ];
    }

    /** site_settings に登録済みか */
    public function isRegistered(): bool
    {
        return SiteSettings::isRegistered($this->value);
    }

    /** config/shocotte.php の既定値 */
    public function configuredDefault(): string
    {
        $default = SiteSettings::definitions()[$this->value]['default'] ?? null;

        return $default === null ? '' : (string) $default;
    }
}
