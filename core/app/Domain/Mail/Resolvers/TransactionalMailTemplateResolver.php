<?php

declare(strict_types=1);

namespace App\Domain\Mail\Resolvers;

use App\Domain\Mail\Dto\ResolvedTransactionalMail;
use App\Domain\Mail\Dto\TransactionalMailCta;
use App\Domain\Mail\Support\TransactionalMailHtml;
use App\Domain\PublicSite\Services\TopSettingsTranslatableCodec;
use App\Domain\Setting\Services\SettingReadService;
use App\Enums\TransactionalMailSettingKey;
use Illuminate\Support\Facades\Config;
use Illuminate\Support\Facades\Lang;
use Illuminate\Support\Str;

/**
 * site_settings + lang/{mailLocale}/mail.php 既定からトランザクションメール文面を解決する
 */
final readonly class TransactionalMailTemplateResolver
{
    /**
     * @param SettingReadService           $settingRead 設定読取
     * @param TopSettingsTranslatableCodec $codec       Translatable encode/decode
     */
    public function __construct(
        private SettingReadService $settingRead,
        private TopSettingsTranslatableCodec $codec,
    ) {}

    /**
     * サイト表示名
     */
    public function siteName(): string
    {
        $siteName = trim((string) ($this->settingRead->value('site_name') ?? ''));
        if ($siteName !== '') {
            return $siteName;
        }

        return (string) Config::get('app.name');
    }

    /**
     * アクセント色（不正時は既定）
     *
     * @param  string|null $draft プレビュー下書き
     */
    public function accentColor(?string $draft = null): string
    {
        $raw = $this->rawOrDraft(TransactionalMailSettingKey::AccentColor, $draft);
        $normalized = self::normalizeAccentColor($raw);

        return $normalized ?? self::defaultAccent();
    }

    /**
     * パスワード再設定メール
     *
     * @param  string                     $resetUrl   リセット URL
     * @param  string                     $email      宛先メール
     * @param  string                     $mailLocale 文面 locale
     * @param  array<string, string>|null $drafts     キー => 下書き（プレビュー用）
     */
    public function passwordReset(
        string $resetUrl,
        string $email,
        string $mailLocale,
        ?array $drafts = null,
    ): ResolvedTransactionalMail {
        $siteName = $this->siteName();
        $tokens = [
            'site_name' => $siteName,
            'reset_url' => $resetUrl,
            'email' => $email,
        ];

        $subject = $this->resolveField(
            TransactionalMailSettingKey::PasswordResetSubject,
            'mail.password_reset.subject',
            $tokens,
            $drafts,
            $mailLocale,
        );
        $introHtml = $this->resolveField(
            TransactionalMailSettingKey::PasswordResetIntroHtml,
            'mail.password_reset.intro_html',
            $tokens,
            $drafts,
            $mailLocale,
        );
        $actionLabel = $this->resolveField(
            TransactionalMailSettingKey::PasswordResetActionLabel,
            'mail.password_reset.action_label',
            $tokens,
            $drafts,
            $mailLocale,
        );
        $footerHtml = $this->resolveField(
            TransactionalMailSettingKey::PasswordResetFooterHtml,
            'mail.password_reset.footer_html',
            $tokens,
            $drafts,
            $mailLocale,
        );

        return new ResolvedTransactionalMail(
            subject: $subject,
            preheader: $this->plainPreview($introHtml),
            siteName: $siteName,
            accentColor: $this->accentColor($this->draftValue($drafts, TransactionalMailSettingKey::AccentColor)),
            introHtml: $introHtml,
            footerHtml: $footerHtml,
            transactionalFooterHtml: $this->sharedFooterHtml($tokens, $drafts, $mailLocale),
            action: new TransactionalMailCta(
                $actionLabel,
                $resetUrl,
                (string) Lang::get('mail.password_reset.action_url_hint', [], $mailLocale),
            ),
        );
    }

    /**
     * フォーム自動確認メール
     *
     * @param  string                                    $formTitle          フォームタイトル
     * @param  list<array{label: string, value: string}> $rows               送信項目
     * @param  string                                    $mailLocale         文面 locale
     * @param  string|null                               $pageFooterOverride ページ末尾上書き（空ならサイト既定）
     * @param  array<string, string>|null                $drafts             プレビュー下書き
     */
    public function formConfirmation(
        string $formTitle,
        array $rows,
        string $mailLocale,
        ?string $pageFooterOverride = null,
        ?array $drafts = null,
    ): ResolvedTransactionalMail {
        $siteName = $this->siteName();
        $tokens = [
            'site_name' => $siteName,
            'form_title' => $formTitle,
        ];

        $subject = $this->resolveField(
            TransactionalMailSettingKey::FormConfirmationSubject,
            'mail.form_confirmation.subject',
            $tokens,
            $drafts,
            $mailLocale,
        );
        $introHtml = $this->resolveField(
            TransactionalMailSettingKey::FormConfirmationIntroHtml,
            'mail.form_confirmation.intro_html',
            $tokens,
            $drafts,
            $mailLocale,
        );

        $pageFooter = trim((string) $pageFooterOverride);
        if ($pageFooter !== '') {
            $footerHtml = nl2br(e($pageFooter));
        } else {
            $footerHtml = $this->resolveField(
                TransactionalMailSettingKey::FormConfirmationFooterHtml,
                'mail.form_confirmation.footer_html',
                $tokens,
                $drafts,
                $mailLocale,
            );
        }

        return new ResolvedTransactionalMail(
            subject: $subject,
            preheader: $this->plainPreview($introHtml),
            siteName: $siteName,
            accentColor: $this->accentColor($this->draftValue($drafts, TransactionalMailSettingKey::AccentColor)),
            introHtml: $introHtml,
            footerHtml: $footerHtml,
            transactionalFooterHtml: $this->sharedFooterHtml($tokens, $drafts, $mailLocale),
            rows: $rows,
        );
    }

    /**
     * 会員メールアドレス確認メール
     *
     * @param  string                     $verifyUrl  確認 URL
     * @param  string                     $email      宛先メール
     * @param  string                     $mailLocale 文面 locale
     * @param  array<string, string>|null $drafts     キー => 下書き（プレビュー用）
     */
    public function emailVerification(
        string $verifyUrl,
        string $email,
        string $mailLocale,
        ?array $drafts = null,
    ): ResolvedTransactionalMail {
        $siteName = $this->siteName();
        $tokens = [
            'site_name' => $siteName,
            'verify_url' => $verifyUrl,
            'email' => $email,
        ];

        $subject = $this->resolveField(
            TransactionalMailSettingKey::VerifyEmailSubject,
            'mail.email_verification.subject',
            $tokens,
            $drafts,
            $mailLocale,
        );
        $introHtml = $this->resolveField(
            TransactionalMailSettingKey::VerifyEmailIntroHtml,
            'mail.email_verification.intro_html',
            $tokens,
            $drafts,
            $mailLocale,
        );
        $actionLabel = $this->resolveField(
            TransactionalMailSettingKey::VerifyEmailActionLabel,
            'mail.email_verification.action_label',
            $tokens,
            $drafts,
            $mailLocale,
        );
        $footerHtml = $this->resolveField(
            TransactionalMailSettingKey::VerifyEmailFooterHtml,
            'mail.email_verification.footer_html',
            $tokens,
            $drafts,
            $mailLocale,
        );

        return new ResolvedTransactionalMail(
            subject: $subject,
            preheader: $this->plainPreview($introHtml),
            siteName: $siteName,
            accentColor: $this->accentColor($this->draftValue($drafts, TransactionalMailSettingKey::AccentColor)),
            introHtml: $introHtml,
            footerHtml: $footerHtml,
            transactionalFooterHtml: $this->sharedFooterHtml($tokens, $drafts, $mailLocale),
            action: new TransactionalMailCta(
                $actionLabel,
                $verifyUrl,
                (string) Lang::get('mail.email_verification.action_url_hint', [], $mailLocale),
            ),
        );
    }

    /**
     * 会員退会完了メール（CTA なし）
     *
     * @param  string                     $email      退会前の宛先メール
     * @param  string                     $name       退会前の表示名
     * @param  string                     $mailLocale 文面 locale
     * @param  array<string, string>|null $drafts     キー => 下書き（プレビュー用）
     */
    public function withdrawal(
        string $email,
        string $name,
        string $mailLocale,
        ?array $drafts = null,
    ): ResolvedTransactionalMail {
        $siteName = $this->siteName();
        $tokens = [
            'site_name' => $siteName,
            'email' => $email,
            'name' => $name,
        ];

        $subject = $this->resolveField(
            TransactionalMailSettingKey::WithdrawalSubject,
            'mail.withdrawal.subject',
            $tokens,
            $drafts,
            $mailLocale,
        );
        $introHtml = $this->resolveField(
            TransactionalMailSettingKey::WithdrawalIntroHtml,
            'mail.withdrawal.intro_html',
            $tokens,
            $drafts,
            $mailLocale,
        );
        $footerHtml = $this->resolveField(
            TransactionalMailSettingKey::WithdrawalFooterHtml,
            'mail.withdrawal.footer_html',
            $tokens,
            $drafts,
            $mailLocale,
        );

        return new ResolvedTransactionalMail(
            subject: $subject,
            preheader: $this->plainPreview($introHtml),
            siteName: $siteName,
            accentColor: $this->accentColor($this->draftValue($drafts, TransactionalMailSettingKey::AccentColor)),
            introHtml: $introHtml,
            footerHtml: $footerHtml,
            transactionalFooterHtml: $this->sharedFooterHtml($tokens, $drafts, $mailLocale),
        );
    }

    /**
     * `#RRGGBB` に正規化（失敗時 null）
     *
     * @param  string $raw 入力
     */
    public static function normalizeAccentColor(string $raw): ?string
    {
        $raw = trim($raw);
        if ($raw === '') {
            return self::defaultAccent();
        }

        if (preg_match('/^#([0-9A-Fa-f]{6})$/', $raw, $m) === 1) {
            return '#'.strtolower($m[1]);
        }

        if (preg_match('/^([0-9A-Fa-f]{6})$/', $raw, $m) === 1) {
            return '#'.strtolower($m[1]);
        }

        return null;
    }

    /** config の製品既定アクセント色 */
    private static function defaultAccent(): string
    {
        $configured = Config::get('shocotte.transactional_mail.default_accent');

        return is_string($configured) && $configured !== '' ? $configured : '#0f766e';
    }

    /**
     * @param  array<string, string>      $tokens     プレースホルダ
     * @param  array<string, string>|null $drafts     下書き
     * @param  string                     $mailLocale 文面 locale
     */
    private function sharedFooterHtml(array $tokens, ?array $drafts, string $mailLocale): string
    {
        return $this->resolveField(
            TransactionalMailSettingKey::SharedFooterHtml,
            'mail.shared.footer_html',
            $tokens,
            $drafts,
            $mailLocale,
        );
    }

    /**
     * @param  TransactionalMailSettingKey $key        設定キー
     * @param  string                      $langKey    Lang キー
     * @param  array<string, string>       $tokens     プレースホルダ
     * @param  array<string, string>|null  $drafts     下書き
     * @param  string                      $mailLocale 文面 locale
     */
    private function resolveField(
        TransactionalMailSettingKey $key,
        string $langKey,
        array $tokens,
        ?array $drafts,
        string $mailLocale,
    ): string {
        $draft = $this->draftValue($drafts, $key);
        if ($draft !== null) {
            $base = trim($draft);

            return self::applyTokens(
                $base !== '' ? $base : (string) Lang::get($langKey, [], $mailLocale),
                $tokens,
            );
        }

        $raw = trim((string) ($this->settingRead->value($key->value, '') ?? ''));
        $resolved = trim((string) ($this->codec->resolveStoredText(
            $raw === '' ? null : $raw,
            $mailLocale,
        ) ?? ''));
        if ($resolved !== '') {
            return self::applyTokens($resolved, $tokens);
        }

        return self::applyTokens((string) Lang::get($langKey, [], $mailLocale), $tokens);
    }

    /**
     * @param  TransactionalMailSettingKey $key   設定キー
     * @param  string|null                 $draft 下書きがあれば優先（空文字も下書きとして扱う）
     */
    private function rawOrDraft(TransactionalMailSettingKey $key, ?string $draft): string
    {
        if ($draft !== null) {
            return trim($draft);
        }

        return trim((string) ($this->settingRead->value($key->value, '') ?? ''));
    }

    /**
     * @param  array<string, string>|null  $drafts 下書きマップ
     * @param  TransactionalMailSettingKey $key    設定キー
     */
    private function draftValue(?array $drafts, TransactionalMailSettingKey $key): ?string
    {
        if ($drafts === null || ! array_key_exists($key->value, $drafts)) {
            return null;
        }

        return $drafts[$key->value];
    }

    /**
     * @param  string                $template テンプレ文字列
     * @param  array<string, string> $tokens   プレースホルダ
     */
    public static function applyTokens(string $template, array $tokens): string
    {
        $replacements = [];
        foreach ($tokens as $name => $value) {
            $replacements['{{'.$name.'}}'] = $value;
        }

        return strtr($template, $replacements);
    }

    /**
     * HTML からプレビュー用短いプレーンテキスト
     *
     * @param  string $html HTML
     */
    private function plainPreview(string $html): string
    {
        $text = TransactionalMailHtml::visibleText($html);

        return Str::limit(preg_replace('/\s+/u', ' ', $text) ?? $text, 120);
    }
}
