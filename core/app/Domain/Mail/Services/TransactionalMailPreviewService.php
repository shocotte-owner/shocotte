<?php

declare(strict_types=1);

namespace App\Domain\Mail\Services;

use App\Domain\Locale\Services\PublicLocaleConfigService;
use App\Domain\Mail\Dto\ResolvedTransactionalMail;
use App\Domain\Mail\Resolvers\TransactionalMailTemplateResolver;
use App\Enums\TransactionalMailSettingKey;
use App\Support\ApiCase;
use App\Support\PublicLocale;
use Throwable;

/**
 * トランザクションメールHTMLプレビューを組み立てる
 */
final class TransactionalMailPreviewService
{
    /**
     * @param TransactionalMailTemplateResolver $resolver           文面リゾルバ
     * @param PublicLocaleConfigService         $publicLocaleConfig 公開 locale
     */
    public function __construct(
        private TransactionalMailTemplateResolver $resolver,
        private PublicLocaleConfigService $publicLocaleConfig,
    ) {}

    /**
     * @param array<string, string|null> $settings      Wire形式の設定値
     * @param string|null                $previewLocale プレビュー表示 locale
     *
     * @throws Throwable プレビューHTMLの描画に失敗した場合.
     */
    public function passwordResetHtml(array $settings, ?string $previewLocale = null): string
    {
        $mailLocale = $this->resolvePreviewLocale($previewLocale);
        $sampleUrl = rtrim((string) config('shocotte.front_url', 'http://127.0.0.1:3000'), '/')
            .'/member/reset-password?token=preview-token&email=preview%40example.com';

        $mail = $this->resolver->passwordReset(
            $sampleUrl,
            'preview@example.com',
            $mailLocale,
            self::draftsFromSettings($settings),
        );

        return $this->render($mail);
    }

    /**
     * @param array<string, string|null> $settings      Wire形式の設定値
     * @param string|null                $previewLocale プレビュー表示 locale
     *
     * @throws Throwable プレビューHTMLの描画に失敗した場合.
     */
    public function emailVerificationHtml(array $settings, ?string $previewLocale = null): string
    {
        $mailLocale = $this->resolvePreviewLocale($previewLocale);
        $sampleUrl = rtrim((string) config('shocotte.front_url', 'http://127.0.0.1:3000'), '/')
            .'/api/member/email/verify/0/preview-hash';

        $mail = $this->resolver->emailVerification(
            $sampleUrl,
            'preview@example.com',
            $mailLocale,
            self::draftsFromSettings($settings),
        );

        return $this->render($mail);
    }

    /**
     * @param array<string, string|null> $settings      Wire形式の設定値
     * @param string|null                $previewLocale プレビュー表示 locale
     *
     * @throws Throwable プレビューHTMLの描画に失敗した場合.
     */
    public function withdrawalHtml(array $settings, ?string $previewLocale = null): string
    {
        $mailLocale = $this->resolvePreviewLocale($previewLocale);
        $mail = $this->resolver->withdrawal(
            'preview@example.com',
            'Preview User',
            $mailLocale,
            self::draftsFromSettings($settings),
        );

        return $this->render($mail);
    }

    /**
     * @param array<string, string|null> $settings      Wire形式の設定値
     * @param string|null                $formTitle     フォームタイトル
     * @param string|null                $pageFooter    ページ末尾上書き
     * @param string|null                $previewLocale プレビュー表示 locale
     *
     * @throws Throwable プレビューHTMLの描画に失敗した場合.
     */
    public function formConfirmationHtml(
        array $settings,
        ?string $formTitle,
        ?string $pageFooter,
        ?string $previewLocale = null,
    ): string {
        $mailLocale = $this->resolvePreviewLocale($previewLocale);
        $title = trim((string) $formTitle);
        $mail = $this->resolver->formConfirmation(
            $title !== '' ? $title : (string) __('admin.errors.mail_preview_form_title'),
            [
                ['label' => (string) __('admin.errors.mail_preview_email_label'), 'value' => 'preview@example.com'],
                ['label' => (string) __('admin.errors.mail_preview_content_label'), 'value' => (string) __('admin.errors.mail_preview_body')],
            ],
            $mailLocale,
            $pageFooter,
            self::draftsFromSettings($settings),
        );

        return $this->render($mail);
    }

    /**
     * プレビュー用 locale を解決する
     *
     * @param string|null $wireLocale Wire previewLocale
     */
    private function resolvePreviewLocale(?string $wireLocale): string
    {
        $trimmed = trim((string) $wireLocale);
        if ($trimmed !== '') {
            return PublicLocale::normalizeWithin(
                $trimmed,
                $this->publicLocaleConfig->configuredLocaleCodes(),
            );
        }

        return $this->publicLocaleConfig->primaryLocale();
    }

    /**
     * @param  array<string, string|null> $settings Wire形式の設定値
     * @return array<string, string>
     */
    private static function draftsFromSettings(array $settings): array
    {
        $keys = array_map(
            static fn (TransactionalMailSettingKey $key): string => $key->value,
            TransactionalMailSettingKey::cases(),
        );
        $normalized = ApiCase::mapSettingKeys($settings, $keys);
        $drafts = [];

        foreach ($keys as $key) {
            if (array_key_exists($key, $normalized)) {
                $drafts[$key] = (string) $normalized[$key];
            }
        }

        return $drafts;
    }

    /**
     * @param ResolvedTransactionalMail $mail 解決済み文面
     *
     * @throws Throwable ビュー描画に失敗した場合.
     */
    private function render(ResolvedTransactionalMail $mail): string
    {
        return view('mail.layouts.transactional', ['mail' => $mail])->render();
    }
}
