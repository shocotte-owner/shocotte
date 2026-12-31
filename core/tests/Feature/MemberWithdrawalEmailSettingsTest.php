<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Domain\Setting\Services\SettingWriteService;
use App\Enums\MemberWithdrawalEmailSettingKey;
use App\Enums\TransactionalMailSettingKey;
use App\Models\Setting;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

/**
 * 会員退会メールの管理設定・プレビュー契約
 */
final class MemberWithdrawalEmailSettingsTest extends TestCase
{
    use RefreshDatabase;

    /** {@inheritDoc} */
    protected function setUp(): void
    {
        parent::setUp();
        (new SettingWriteService)->ensureRegisteredKeysExist();
    }

    /** 管理プレビューが HTML を返す */
    public function test_admin_withdrawal_preview_returns_html(): void
    {
        Sanctum::actingAs(User::factory()->admin()->create());

        $html = $this->postJson('/api/admin/settings/mail/preview/withdrawal', [
            'settings' => [
                'memberWithdrawalEmailSubject' => 'WithdrawPreviewToken',
            ],
        ])
            ->assertOk()
            ->json('html');

        $this->assertIsString($html);
        $this->assertStringContainsString('<!DOCTYPE html>', $html);
        $this->assertStringContainsString('WithdrawPreviewToken', $html);
    }

    /** 退会メール設定と送信トグルを保存できる */
    public function test_admin_can_save_withdrawal_mail_settings(): void
    {
        Sanctum::actingAs(User::factory()->admin()->create());

        $this->putJson('/api/admin/settings', [
            'settings' => [
                'memberWithdrawalEmailEnabled' => '1',
                'memberWithdrawalEmailSubject' => 'SavedWithdrawalSubject',
                'memberWithdrawalEmailIntroHtml' => '<p>intro</p>',
                'memberWithdrawalEmailFooterHtml' => '<p>footer</p>',
            ],
        ])->assertOk();

        $this->assertSame(
            '1',
            Setting::query()
                ->where('key', MemberWithdrawalEmailSettingKey::Enabled->value)
                ->value('value'),
        );
        $this->assertSame(
            'SavedWithdrawalSubject',
            Setting::query()
                ->where('key', TransactionalMailSettingKey::WithdrawalSubject->value)
                ->value('value'),
        );
    }

    /** 会員機能 OFF でも管理は退会メール文面を保存・プレビューできる */
    public function test_withdrawal_mail_settings_remain_editable_when_member_disabled(): void
    {
        Setting::query()->where('key', 'member_enabled')->update(['value' => '0']);
        Sanctum::actingAs(User::factory()->admin()->create());

        $this->putJson('/api/admin/settings', [
            'settings' => [
                'memberWithdrawalEmailEnabled' => '1',
                'memberWithdrawalEmailSubject' => 'MemberOffSubject',
            ],
        ])->assertOk();

        $html = $this->postJson('/api/admin/settings/mail/preview/withdrawal', [
            'settings' => [
                'memberWithdrawalEmailSubject' => 'MemberOffPreview',
            ],
        ])
            ->assertOk()
            ->json('html');

        $this->assertIsString($html);
        $this->assertStringContainsString('MemberOffPreview', $html);
        $this->assertSame(
            '0',
            Setting::query()->where('key', 'member_enabled')->value('value'),
        );
        $this->assertSame(
            '1',
            Setting::query()
                ->where('key', MemberWithdrawalEmailSettingKey::Enabled->value)
                ->value('value'),
        );
    }

    /** 公開設定 API に退会メールキーを出さない */
    public function test_public_settings_omit_withdrawal_email_keys(): void
    {
        Setting::query()->updateOrCreate(
            ['key' => MemberWithdrawalEmailSettingKey::Enabled->value],
            ['value' => '1', 'public_visible' => false],
        );

        $this->getJson('/api/settings')
            ->assertOk()
            ->assertJsonMissingPath('memberWithdrawalEmailEnabled')
            ->assertJsonMissingPath('memberWithdrawalEmailSubject')
            ->assertJsonMissingPath('memberWithdrawalEmailIntroHtml')
            ->assertJsonMissingPath('memberWithdrawalEmailFooterHtml');
    }
}
