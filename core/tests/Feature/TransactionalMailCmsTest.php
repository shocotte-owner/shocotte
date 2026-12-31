<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Enums\RoleSlug;
use App\Models\User;
use App\Notifications\MemberPasswordResetNotification;
use Exception;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Notification;
use JsonException;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

/** パスワード再設定メールとプレビュー API */
class TransactionalMailCmsTest extends TestCase
{
    use RefreshDatabase;

    /** 会員パスワード再設定でカスタム通知が送られる
     *
     * @throws Exception 失敗した場合.
     */
    public function test_password_reset_sends_member_notification(): void
    {
        Notification::fake();

        $customer = User::factory()->create([
            'role' => RoleSlug::Customer->value,
            'email' => 'customer@example.com',
        ]);

        $this->postJson('/api/member/password-reset', [
            'email' => $customer->email,
        ])->assertOk();

        Notification::assertSentTo($customer, MemberPasswordResetNotification::class);
    }

    /** 管理プレビュー（パスワード再設定）が HTML を返す */
    public function test_admin_password_reset_preview_returns_html(): void
    {
        Sanctum::actingAs(User::factory()->admin()->create());

        $html = $this->postJson('/api/admin/settings/mail/preview/password-reset', [
            'settings' => [
                'memberPasswordResetEmailSubject' => 'PreviewSubjectToken',
            ],
        ])
            ->assertOk()
            ->json('html');

        $this->assertIsString($html);
        $this->assertStringContainsString('<!DOCTYPE html>', $html);
        $this->assertStringContainsString('PreviewSubjectToken', $html);
    }

    /** 管理プレビュー（フォーム確認）が HTML を返す */
    public function test_admin_form_confirmation_preview_returns_html(): void
    {
        Sanctum::actingAs(User::factory()->admin()->create());

        $html = $this->postJson('/api/admin/settings/mail/preview/form-confirmation', [
            'settings' => [
                'formConfirmationEmailSubject' => 'FormPreviewToken {{form_title}}',
            ],
            'formTitle' => 'コンタクト',
        ])
            ->assertOk()
            ->json('html');

        $this->assertIsString($html);
        $this->assertStringContainsString('FormPreviewToken', $html);
        $this->assertStringContainsString('コンタクト', $html);
    }

    /** 管理プレビューは previewLocale で lang フォールバックを切り替える */
    public function test_admin_password_reset_preview_uses_preview_locale(): void
    {
        $this->enablePublicI18n();
        Sanctum::actingAs(User::factory()->admin()->create());

        $html = $this->postJson('/api/admin/settings/mail/preview/password-reset', [
            'settings' => [],
            'previewLocale' => 'en',
        ])
            ->assertOk()
            ->json('html');

        $this->assertIsString($html);
        $this->assertStringContainsString('Reset your password', $html);
    }

    /** previewLocale 未指定時は主言語の lang フォールバックを使う */
    public function test_admin_password_reset_preview_without_preview_locale_uses_primary(): void
    {
        $this->enablePublicI18n(['public_primary_locale' => 'ja']);
        Sanctum::actingAs(User::factory()->admin()->create());

        $html = $this->postJson('/api/admin/settings/mail/preview/password-reset', [
            'settings' => [],
        ])
            ->assertOk()
            ->json('html');

        $this->assertIsString($html);
        $this->assertStringContainsString('パスワード', $html);
    }

    /** メール設定の不正アクセント色は 422 */
    public function test_settings_update_rejects_invalid_mail_accent(): void
    {
        Sanctum::actingAs(User::factory()->admin()->create());

        $this->putJson('/api/admin/settings', [
            'settings' => [
                'mailAccentColor' => 'not-a-color',
            ],
        ])->assertUnprocessable();
    }

    /** 公開多言語 ON 時はメール件名を locale マップで保存できる
     * @throws JsonException JSON encode failed.
     */
    public function test_admin_saves_mail_subject_locale_map_when_i18n_enabled(): void
    {
        $this->enablePublicI18n();
        Sanctum::actingAs(User::factory()->admin()->create());

        $map = json_encode([
            'ja' => 'JA件名',
            'en' => 'EN subject',
        ], JSON_THROW_ON_ERROR);

        $this->putJson('/api/admin/settings', [
            'settings' => [
                'memberPasswordResetEmailSubject' => $map,
            ],
        ])->assertOk();

        $admin = $this->getJson('/api/admin/settings')->assertOk()->json();
        $row = collect($admin)->first(
            static fn (array $item): bool => ($item['key'] ?? null) === 'memberPasswordResetEmailSubject',
        );
        $this->assertIsArray($row);
        $this->assertSame($map, $row['value']);
    }

    /** 公開多言語 OFF 時は非主言語のみのメール件名マップを拒否する */
    public function test_admin_rejects_non_primary_mail_subject_locale_map_when_disabled(): void
    {
        Sanctum::actingAs(User::factory()->admin()->create());

        $this->putJson('/api/admin/settings', [
            'settings' => [
                'memberPasswordResetEmailSubject' => json_encode(
                    ['en' => 'English only'],
                    JSON_THROW_ON_ERROR,
                ),
            ],
        ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['settings.memberPasswordResetEmailSubject']);
    }

    /** メール設定キーの snake Wire In は拒否し、422 キーは camel */
    public function test_admin_rejects_snake_mail_setting_wire_key(): void
    {
        Sanctum::actingAs(User::factory()->admin()->create());

        $this->putJson('/api/admin/settings', [
            'settings' => [
                'member_password_reset_email_subject' => 'Snake Subject',
            ],
        ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['settings.memberPasswordResetEmailSubject']);
    }
}
