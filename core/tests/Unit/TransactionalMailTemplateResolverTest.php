<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Domain\Mail\Resolvers\TransactionalMailTemplateResolver;
use App\Domain\Mail\Services\TransactionalMailSettingsValidator;
use App\Domain\Setting\Dto\SettingSnapshot;
use App\Enums\TransactionalMailSettingKey;
use App\Models\Setting;
use App\Support\SiteSettings;
use Illuminate\Foundation\Testing\RefreshDatabase;
use JsonException;
use Tests\TestCase;

/** トランザクションメール文面の解決 */
class TransactionalMailTemplateResolverTest extends TestCase
{
    use RefreshDatabase;

    /** enum キーがすべて site_settings に登録されている */
    public function test_all_setting_keys_are_registered(): void
    {
        foreach (TransactionalMailSettingKey::cases() as $case) {
            $this->assertTrue(
                SiteSettings::isRegistered($case->value),
                "Missing site_settings definition for {$case->value}",
            );
        }
    }

    /** 空設定では製品既定件名になる */
    public function test_password_reset_uses_lang_defaults_when_settings_empty(): void
    {
        $mail = app(TransactionalMailTemplateResolver::class)->passwordReset(
            'https://example.com/reset',
            'ada@example.com',
            'ja',
        );

        $this->assertStringContainsString('パスワード再設定', $mail->subject);
        $this->assertStringContainsString('ada@example.com', $mail->introHtml);
        $this->assertSame('#0f766e', $mail->accentColor);
        $this->assertNotNull($mail->action);
        $this->assertSame('https://example.com/reset', $mail->action->url);
    }

    /** mailLocale が en のとき空設定でも lang/en/mail.php に落ちる */
    public function test_password_reset_uses_en_lang_defaults_for_mail_locale(): void
    {
        $mail = app(TransactionalMailTemplateResolver::class)->passwordReset(
            'https://example.com/reset',
            'ada@example.com',
            'en',
        );

        $this->assertStringContainsString('Reset your password', $mail->subject);
        $this->assertStringContainsString('ada@example.com', $mail->introHtml);
        $this->assertNotNull($mail->action);
        $this->assertStringContainsString('paste this URL', $mail->action->urlHint);
    }

    /** locale マップ保存値は mailLocale で解決する
     *
     * @throws JsonException JSON encode failed.
     */
    public function test_password_reset_resolves_locale_map_by_mail_locale(): void
    {
        $this->enablePublicI18n();
        Setting::query()->updateOrCreate(
            ['key' => TransactionalMailSettingKey::PasswordResetSubject->value],
            [
                'value' => json_encode([
                    'ja' => 'JA件名 {{site_name}}',
                    'en' => 'EN subject {{site_name}}',
                ], JSON_THROW_ON_ERROR),
                'public_visible' => false,
            ],
        );
        Setting::query()->updateOrCreate(
            ['key' => 'site_name'],
            ['value' => 'DemoSite', 'public_visible' => true],
        );

        $resolver = app(TransactionalMailTemplateResolver::class);
        $ja = $resolver->passwordReset('https://example.com/reset', 'ada@example.com', 'ja');
        $en = $resolver->passwordReset('https://example.com/reset', 'ada@example.com', 'en');

        $this->assertSame('JA件名 DemoSite', $ja->subject);
        $this->assertSame('EN subject DemoSite', $en->subject);
    }

    /** メール確認は製品既定件名になる */
    public function test_email_verification_uses_lang_defaults(): void
    {
        $mail = app(TransactionalMailTemplateResolver::class)->emailVerification(
            'https://example.com/verify',
            'ada@example.com',
            'ja',
        );

        $this->assertStringContainsString('メールアドレスの確認', $mail->subject);
        $this->assertNotNull($mail->action);
        $this->assertSame('https://example.com/verify', $mail->action->url);
    }

    /** 退会完了メールは製品既定件名になり CTA は無い */
    public function test_withdrawal_uses_lang_defaults_without_cta(): void
    {
        $mail = app(TransactionalMailTemplateResolver::class)->withdrawal(
            'ada@example.com',
            'Ada',
            'ja',
        );

        $this->assertStringContainsString('退会手続きが完了しました', $mail->subject);
        $this->assertStringContainsString('ada@example.com', $mail->introHtml);
        $this->assertStringContainsString('Ada', $mail->introHtml);
        $this->assertNull($mail->action);
    }

    /** 退会完了メールは設定件名を差し替える */
    public function test_withdrawal_uses_custom_subject(): void
    {
        Setting::query()->updateOrCreate(
            ['key' => TransactionalMailSettingKey::WithdrawalSubject->value],
            [
                'value' => 'BYE {{site_name}}',
                'public_visible' => false,
            ],
        );
        Setting::query()->updateOrCreate(
            ['key' => 'site_name'],
            ['value' => 'DemoSite', 'public_visible' => true],
        );

        $mail = app(TransactionalMailTemplateResolver::class)->withdrawal(
            'ada@example.com',
            'Ada',
            'ja',
        );

        $this->assertSame('BYE DemoSite', $mail->subject);
    }

    /** 設定があれば件名を差し替える */
    public function test_password_reset_uses_custom_subject(): void
    {
        Setting::query()->updateOrCreate(
            ['key' => TransactionalMailSettingKey::PasswordResetSubject->value],
            [
                'value' => 'CUSTOM {{site_name}}',
                'public_visible' => false,
            ],
        );
        Setting::query()->updateOrCreate(
            ['key' => 'site_name'],
            ['value' => 'DemoSite', 'public_visible' => true],
        );

        $mail = app(TransactionalMailTemplateResolver::class)->passwordReset(
            'https://example.com/reset',
            'ada@example.com',
            'ja',
        );

        $this->assertSame('CUSTOM DemoSite', $mail->subject);
    }

    /** フォーム末尾はページ上書きがサイト既定より優先 */
    public function test_form_confirmation_page_footer_overrides_site_default(): void
    {
        Setting::query()->updateOrCreate(
            ['key' => TransactionalMailSettingKey::FormConfirmationFooterHtml->value],
            [
                'value' => '<p>サイト既定</p>',
                'public_visible' => false,
            ],
        );

        $resolver = app(TransactionalMailTemplateResolver::class);
        $withOverride = $resolver->formConfirmation('お問合せ', [], 'ja', "ページ専用\n末尾");
        $withoutOverride = $resolver->formConfirmation('お問合せ', [], 'ja', '');

        $this->assertStringContainsString('ページ専用', $withOverride->footerHtml);
        $this->assertStringNotContainsString('サイト既定', $withOverride->footerHtml);
        $this->assertStringContainsString('サイト既定', $withoutOverride->footerHtml);
    }

    /** 不正なアクセント色は検証エラー */
    public function test_validate_admin_settings_rejects_bad_accent(): void
    {
        $errors = app(TransactionalMailSettingsValidator::class)->validateAdminSettings([
            TransactionalMailSettingKey::AccentColor->value => 'red',
        ], new SettingSnapshot([]));

        $this->assertArrayHasKey(TransactionalMailSettingKey::AccentColor->value, $errors);
    }

    /** 公開多言語 OFF 時は DB に無い非主言語の件名マップを拒否する */
    public function test_validate_admin_settings_rejects_non_primary_locale_when_disabled(): void
    {
        $errors = app(TransactionalMailSettingsValidator::class)->validateAdminSettings([
            TransactionalMailSettingKey::PasswordResetSubject->value => json_encode(
                ['en' => 'English only'],
                JSON_THROW_ON_ERROR,
            ),
        ], new SettingSnapshot([]));

        $this->assertArrayHasKey(TransactionalMailSettingKey::PasswordResetSubject->value, $errors);
    }

    /** 公開多言語 OFF でも既存保存の en は許可する */
    public function test_validate_admin_settings_allows_existing_en_when_disabled(): void
    {
        $key = TransactionalMailSettingKey::PasswordResetSubject->value;
        $stored = json_encode(['ja' => '件名', 'en' => 'Subject'], JSON_THROW_ON_ERROR);
        $errors = app(TransactionalMailSettingsValidator::class)->validateAdminSettings([
            $key => $stored,
        ], new SettingSnapshot([$key => $stored]));

        $this->assertSame([], $errors);
    }
}
