<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Domain\Locale\Enums\PublicLocaleCookie;
use App\Enums\MemberWithdrawalEmailSettingKey;
use App\Enums\RoleSlug;
use App\Enums\TransactionalMailSettingKey;
use App\Enums\Visibility;
use App\Mail\FormSubmissionConfirmationMail;
use App\Models\Page;
use App\Models\Setting;
use App\Models\User;
use App\Notifications\MemberPasswordResetNotification;
use App\Notifications\MemberVerifyEmailNotification;
use App\Notifications\MemberWithdrawalNotification;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Notification;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

/** トランザクションメール送信時の mailLocale 明示伝播 */
final class TransactionalMailLocalePropagationTest extends TestCase
{
    use RefreshDatabase;

    /** 公開多言語 OFF 時は Cookie en を無視し主言語の既定文面になる */
    public function test_password_reset_uses_primary_locale_when_i18n_disabled(): void
    {
        Notification::fake();
        $customer = User::factory()->create([
            'role' => RoleSlug::Customer->value,
            'email' => 'customer@example.com',
        ]);

        $this->call(
            'POST',
            '/api/member/password-reset',
            ['email' => $customer->email],
            [PublicLocaleCookie::Visitor->value => 'en'],
            [],
            ['HTTP_ACCEPT' => 'application/json'],
        )->assertOk();

        Notification::assertSentTo(
            $customer,
            MemberPasswordResetNotification::class,
            static function (
                MemberPasswordResetNotification $notification,
                array $channels,
                object $notifiable,
            ): bool {
                assert($notifiable instanceof User);
                $mail = $notification->toMail($notifiable);

                return str_contains($mail->mail->subject, 'パスワード再設定');
            },
        );
    }

    /** 公開多言語 ON + Cookie en では未ログイン PW 再設定が en 既定文面になる */
    public function test_password_reset_uses_visitor_cookie_locale_when_i18n_enabled(): void
    {
        $this->enablePublicI18n();
        Notification::fake();
        $customer = User::factory()->create([
            'role' => RoleSlug::Customer->value,
            'email' => 'customer@example.com',
        ]);

        $this->call(
            'POST',
            '/api/member/password-reset',
            ['email' => $customer->email],
            [PublicLocaleCookie::Visitor->value => 'en'],
            [],
            ['HTTP_ACCEPT' => 'application/json'],
        )->assertOk();

        Notification::assertSentTo(
            $customer,
            MemberPasswordResetNotification::class,
            static function (
                MemberPasswordResetNotification $notification,
                array $channels,
                object $notifiable,
            ): bool {
                assert($notifiable instanceof User);
                $mail = $notification->toMail($notifiable);

                return str_contains($mail->mail->subject, 'Reset your password');
            },
        );
    }

    /** 登録時の確認メールも Cookie en で en 既定文面になる */
    public function test_register_verification_mail_uses_visitor_cookie_locale(): void
    {
        $this->enablePublicI18n();
        Notification::fake();
        $this->withSession([]);

        $this->call(
            'POST',
            '/api/member/register',
            [
                'email' => 'verify-en@example.com',
                'password' => 'password123',
            ],
            [PublicLocaleCookie::Visitor->value => 'en'],
            [],
            ['HTTP_ACCEPT' => 'application/json'],
        )
            ->assertCreated()
            ->assertJsonPath('emailVerificationRequired', true);

        $user = User::query()->where('email', 'verify-en@example.com')->firstOrFail();
        Notification::assertSentTo(
            $user,
            MemberVerifyEmailNotification::class,
            static function (
                MemberVerifyEmailNotification $notification,
                array $channels,
                object $notifiable,
            ): bool {
                assert($notifiable instanceof User);
                $mail = $notification->toMail($notifiable);

                return str_contains($mail->mail->subject, 'Confirm your email address');
            },
        );
    }

    /** ログイン退会 POST も Cookie en で en 既定文面になる */
    public function test_withdraw_mail_uses_visitor_cookie_locale(): void
    {
        $this->enablePublicI18n();
        Notification::fake();
        Setting::query()->updateOrCreate(
            ['key' => MemberWithdrawalEmailSettingKey::Enabled->value],
            ['value' => '1', 'public_visible' => false],
        );

        $user = User::factory()->create([
            'role' => RoleSlug::Customer->value,
            'email' => 'withdraw-en@example.com',
            'name' => 'Withdraw En',
            'password' => 'password123',
        ]);
        Sanctum::actingAs($user);

        $this->call(
            'POST',
            '/api/member/withdraw',
            [],
            [PublicLocaleCookie::Visitor->value => 'en'],
            [],
            ['HTTP_ACCEPT' => 'application/json'],
        )->assertOk();

        Notification::assertSentOnDemand(
            MemberWithdrawalNotification::class,
            static function (
                MemberWithdrawalNotification $notification,
                array $channels,
                object $notifiable,
            ): bool {
                if (($notifiable->routes['mail'] ?? null) !== 'withdraw-en@example.com') {
                    return false;
                }

                $mail = $notification->toMail($notifiable);

                return str_contains($mail->mail->subject, 'membership has been cancelled');
            },
        );
    }

    /** フォーム確認メールの件名に訪問者 locale のページタイトルが入る */
    public function test_form_confirmation_subject_uses_visitor_locale_page_title(): void
    {
        $this->enablePublicI18n();
        Mail::fake();

        $form = Page::factory()->create([
            'page_type' => 'form',
            'visibility' => Visibility::Public->value,
            'title' => [
                'ja' => '日本語フォーム',
                'en' => 'English Form',
            ],
            'form_parts' => [
                [
                    'fieldKey' => 'email',
                    'partType' => 'input_email',
                    'label' => 'Email',
                    'required' => true,
                ],
            ],
            'form_send_confirmation_email' => true,
            'form_confirmation_email_field_key' => 'email',
        ]);

        $this->call(
            'POST',
            '/api/forms/'.$form->slug,
            ['email' => 'ada@example.com'],
            [PublicLocaleCookie::Visitor->value => 'en'],
            [],
            ['HTTP_ACCEPT' => 'application/json'],
        )->assertCreated();

        Mail::assertSent(
            FormSubmissionConfirmationMail::class,
            static function (FormSubmissionConfirmationMail $mail): bool {
                return str_contains($mail->mail->subject, 'English Form');
            },
        );
    }

    /** 公開多言語 ON かつ Cookie 無しでは主言語の既定文面になる */
    public function test_password_reset_without_cookie_uses_primary_when_i18n_enabled(): void
    {
        $this->enablePublicI18n();
        Notification::fake();
        $customer = User::factory()->create([
            'role' => RoleSlug::Customer->value,
            'email' => 'customer@example.com',
        ]);

        $this->postJson('/api/member/password-reset', [
            'email' => $customer->email,
        ])->assertOk();

        Notification::assertSentTo(
            $customer,
            MemberPasswordResetNotification::class,
            static function (
                MemberPasswordResetNotification $notification,
                array $channels,
                object $notifiable,
            ): bool {
                assert($notifiable instanceof User);
                $mail = $notification->toMail($notifiable);

                return str_contains($mail->mail->subject, 'パスワード再設定');
            },
        );
    }

    /** 公開多言語 OFF 時はフォーム確認も Cookie en を無視し主言語タイトルになる */
    public function test_form_confirmation_ignores_cookie_when_i18n_disabled(): void
    {
        Mail::fake();

        $form = Page::factory()->create([
            'page_type' => 'form',
            'visibility' => Visibility::Public->value,
            'title' => [
                'ja' => '日本語フォーム',
                'en' => 'English Form',
            ],
            'form_parts' => [
                [
                    'fieldKey' => 'email',
                    'partType' => 'input_email',
                    'label' => 'Email',
                    'required' => true,
                ],
            ],
            'form_send_confirmation_email' => true,
            'form_confirmation_email_field_key' => 'email',
        ]);

        $this->call(
            'POST',
            '/api/forms/'.$form->slug,
            ['email' => 'ada@example.com'],
            [PublicLocaleCookie::Visitor->value => 'en'],
            [],
            ['HTTP_ACCEPT' => 'application/json'],
        )->assertCreated();

        Mail::assertSent(
            FormSubmissionConfirmationMail::class,
            static function (FormSubmissionConfirmationMail $mail): bool {
                return str_contains($mail->mail->subject, '日本語フォーム')
                    && ! str_contains($mail->mail->subject, 'English Form');
            },
        );
    }

    /** フォーム確認メール件名は保存済み locale マップを mailLocale で解決する */
    public function test_form_confirmation_subject_uses_stored_locale_map(): void
    {
        $this->enablePublicI18n();
        Mail::fake();
        Setting::query()->updateOrCreate(
            ['key' => TransactionalMailSettingKey::FormConfirmationSubject->value],
            [
                'value' => json_encode([
                    'ja' => 'JAフォーム件名',
                    'en' => 'EN form subject',
                ], JSON_THROW_ON_ERROR),
                'public_visible' => false,
            ],
        );

        $form = Page::factory()->create([
            'page_type' => 'form',
            'visibility' => Visibility::Public->value,
            'title' => [
                'ja' => '日本語フォーム',
                'en' => 'English Form',
            ],
            'form_parts' => [
                [
                    'fieldKey' => 'email',
                    'partType' => 'input_email',
                    'label' => 'Email',
                    'required' => true,
                ],
            ],
            'form_send_confirmation_email' => true,
            'form_confirmation_email_field_key' => 'email',
        ]);

        $this->call(
            'POST',
            '/api/forms/'.$form->slug,
            ['email' => 'ada@example.com'],
            [PublicLocaleCookie::Visitor->value => 'en'],
            [],
            ['HTTP_ACCEPT' => 'application/json'],
        )->assertCreated();

        Mail::assertSent(
            FormSubmissionConfirmationMail::class,
            static function (FormSubmissionConfirmationMail $mail): bool {
                return $mail->mail->subject === 'EN form subject';
            },
        );
    }

    /** 確認メール再送も Cookie en で en 既定文面になる */
    public function test_verification_resend_uses_visitor_cookie_locale(): void
    {
        $this->enablePublicI18n();
        Notification::fake();

        $user = User::factory()->create([
            'role' => RoleSlug::Customer->value,
            'email' => 'resend-en@example.com',
            'email_verified_at' => null,
        ]);

        $this->call(
            'POST',
            '/api/member/email/verification-notification',
            ['email' => $user->email],
            [PublicLocaleCookie::Visitor->value => 'en'],
            [],
            ['HTTP_ACCEPT' => 'application/json'],
        )->assertOk();

        Notification::assertSentTo(
            $user,
            MemberVerifyEmailNotification::class,
            static function (
                MemberVerifyEmailNotification $notification,
                array $channels,
                object $notifiable,
            ): bool {
                assert($notifiable instanceof User);
                $mail = $notification->toMail($notifiable);

                return str_contains($mail->mail->subject, 'Confirm your email address');
            },
        );
    }

    /** 保存済み locale マップ件名は mailLocale で解決する */
    public function test_password_reset_uses_stored_locale_map_for_mail_locale(): void
    {
        $this->enablePublicI18n();
        Notification::fake();
        Setting::query()->updateOrCreate(
            ['key' => TransactionalMailSettingKey::PasswordResetSubject->value],
            [
                'value' => json_encode([
                    'ja' => 'JA件名',
                    'en' => 'EN subject',
                ], JSON_THROW_ON_ERROR),
                'public_visible' => false,
            ],
        );

        $customer = User::factory()->create([
            'role' => RoleSlug::Customer->value,
            'email' => 'customer@example.com',
        ]);

        $this->call(
            'POST',
            '/api/member/password-reset',
            ['email' => $customer->email],
            [PublicLocaleCookie::Visitor->value => 'en'],
            [],
            ['HTTP_ACCEPT' => 'application/json'],
        )->assertOk();

        Notification::assertSentTo(
            $customer,
            MemberPasswordResetNotification::class,
            static function (
                MemberPasswordResetNotification $notification,
                array $channels,
                object $notifiable,
            ): bool {
                assert($notifiable instanceof User);
                $mail = $notification->toMail($notifiable);

                return $mail->mail->subject === 'EN subject';
            },
        );
    }
}
