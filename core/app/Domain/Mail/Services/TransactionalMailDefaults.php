<?php

declare(strict_types=1);

namespace App\Domain\Mail\Services;

use App\Enums\TransactionalMailSettingKey;
use App\Support\AdminLocale;
use Illuminate\Support\Facades\Config;
use Illuminate\Support\Facades\Lang;
use JsonException;

/**
 * トランザクションメールの製品既定文面（シード・ensure 用）
 */
final class TransactionalMailDefaults
{
    /**
     * サイト設定に投入する既定値（各 locale の lang/{locale}/mail.php）
     *
     * @return array<string, string> Setting key => value
     *
     * @throws JsonException JSON encode failed.
     */
    public static function values(): array
    {
        return [
            TransactionalMailSettingKey::AccentColor->value => self::defaultAccent(),
            TransactionalMailSettingKey::SharedFooterHtml->value => self::lineMap('mail.shared.footer_html'),
            TransactionalMailSettingKey::PasswordResetSubject->value => self::lineMap('mail.password_reset.subject'),
            TransactionalMailSettingKey::PasswordResetIntroHtml->value => self::lineMap('mail.password_reset.intro_html'),
            TransactionalMailSettingKey::PasswordResetActionLabel->value => self::lineMap('mail.password_reset.action_label'),
            TransactionalMailSettingKey::PasswordResetFooterHtml->value => self::lineMap('mail.password_reset.footer_html'),
            TransactionalMailSettingKey::FormConfirmationSubject->value => self::lineMap('mail.form_confirmation.subject'),
            TransactionalMailSettingKey::FormConfirmationIntroHtml->value => self::lineMap('mail.form_confirmation.intro_html'),
            TransactionalMailSettingKey::FormConfirmationFooterHtml->value => self::lineMap('mail.form_confirmation.footer_html'),
            TransactionalMailSettingKey::VerifyEmailSubject->value => self::lineMap('mail.email_verification.subject'),
            TransactionalMailSettingKey::VerifyEmailIntroHtml->value => self::lineMap('mail.email_verification.intro_html'),
            TransactionalMailSettingKey::VerifyEmailActionLabel->value => self::lineMap('mail.email_verification.action_label'),
            TransactionalMailSettingKey::VerifyEmailFooterHtml->value => self::lineMap('mail.email_verification.footer_html'),
            TransactionalMailSettingKey::WithdrawalSubject->value => self::lineMap('mail.withdrawal.subject'),
            TransactionalMailSettingKey::WithdrawalIntroHtml->value => self::lineMap('mail.withdrawal.intro_html'),
            TransactionalMailSettingKey::WithdrawalFooterHtml->value => self::lineMap('mail.withdrawal.footer_html'),
        ];
    }

    /** config の製品既定アクセント色 */
    private static function defaultAccent(): string
    {
        $configured = Config::get('shocotte.transactional_mail.default_accent');

        return is_string($configured) && $configured !== '' ? $configured : '#0f766e';
    }

    /**
     * lang/{locale}/mail.php が存在する locale の文面を locale マップ JSON にする
     *
     * @param  string $key 翻訳キー
     *
     * @throws JsonException JSON encode failed.
     */
    private static function lineMap(string $key): string
    {
        $map = [];
        foreach (self::mailLocales() as $locale) {
            $map[$locale] = (string) Lang::get($key, [], $locale);
        }

        if (count($map) === 1) {
            return (string) reset($map);
        }

        return json_encode($map, JSON_THROW_ON_ERROR | JSON_UNESCAPED_UNICODE);
    }

    /**
     * lang 配下の mail.php がある locale 一覧
     *
     * @return list<string>
     */
    private static function mailLocales(): array
    {
        $pattern = lang_path('*'.DIRECTORY_SEPARATOR.'mail.php');
        $files = glob($pattern);
        if ($files === false) {
            return ['ja'];
        }

        $codes = [];
        foreach ($files as $file) {
            $code = basename(dirname($file));
            if ($code !== '' && AdminLocale::isValidLocaleTag($code)) {
                $codes[] = $code;
            }
        }

        sort($codes);

        return $codes !== [] ? $codes : ['ja'];
    }
}
