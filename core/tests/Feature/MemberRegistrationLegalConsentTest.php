<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Domain\Setting\Services\SettingWriteService;
use App\Enums\MemberRegistrationLegalSettingKey;
use App\Models\MemberRegistrationLegalVersion;
use App\Models\Setting;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

/** 会員登録規約同意 API */
final class MemberRegistrationLegalConsentTest extends TestCase
{
    use RefreshDatabase;

    /** {@inheritDoc} */
    protected function setUp(): void
    {
        parent::setUp();
        (new SettingWriteService)->ensureRegisteredKeysExist();
    }

    /** 必須時に agree なしは 422（camelCase） */
    public function test_register_requires_agrees_when_legal_required(): void
    {
        $this->enableLegalWithHtml('<p>Privacy</p>', '<p>Terms</p>');

        $this->postJson('/api/member/register', [
            'email' => 'legal@example.com',
            'password' => 'password123',
        ])->assertUnprocessable()
            ->assertJsonValidationErrors(['agreePrivacy', 'agreeTerms']);
    }

    /** agree ありで 201 かつ users に版・同意日時 */
    public function test_register_records_legal_version_when_agreed(): void
    {
        $this->enableLegalWithHtml('<p>Privacy</p>', '<p>Terms</p>');

        $this->postJson('/api/member/register', [
            'email' => 'legal-ok@example.com',
            'password' => 'password123',
            'agreePrivacy' => '1',
            'agreeTerms' => '1',
        ])->assertCreated();

        $user = User::query()->where('email', 'legal-ok@example.com')->first();
        self::assertNotNull($user);
        self::assertNotNull($user->member_registration_legal_version_id);
        self::assertNotNull($user->member_registration_legal_consented_at);
        self::assertSame(1, MemberRegistrationLegalVersion::query()->count());
        self::assertSame(
            '<p>Privacy</p>',
            $user->memberRegistrationLegalVersion?->privacy_html,
        );
    }

    /** 管理で空 HTML + legal ON は 422 */
    public function test_admin_settings_reject_empty_html_when_legal_enabled(): void
    {
        Sanctum::actingAs(User::factory()->admin()->create());

        $this->putJson('/api/admin/settings', [
            'settings' => [
                'memberRegistrationLegalEnabled' => '1',
                'memberRegistrationPrivacyHtml' => '<p></p>',
                'memberRegistrationTermsHtml' => '<p>Terms</p>',
            ],
        ])->assertUnprocessable()
            ->assertJsonValidationErrors(['settings.memberRegistrationPrivacyHtml']);
    }

    /** 公開 settings に required フラグと HTML が載る */
    public function test_public_settings_expose_legal_required_flag(): void
    {
        $this->enableLegalWithHtml('<p>Privacy</p>', '<p>Terms</p>');

        $json = $this->getJson('/api/settings')->assertOk()->json();

        self::assertSame('1', $json['memberRegistrationLegalRequired']);
        self::assertSame('<p>Privacy</p>', $json['memberRegistrationPrivacyHtml']);
        self::assertSame('<p>Terms</p>', $json['memberRegistrationTermsHtml']);
    }

    /** 会員 OFF 時は legal required を 0 にする */
    public function test_public_settings_force_legal_required_off_when_member_disabled(): void
    {
        $this->enableLegalWithHtml('<p>Privacy</p>', '<p>Terms</p>');
        Setting::query()->where('key', 'member_enabled')->update(['value' => '0']);

        $json = $this->getJson('/api/settings')->assertOk()->json();

        self::assertSame('0', $json['memberRegistrationLegalRequired']);
    }

    /**
     * 規約表示を ON にし両 HTML を設定する
     *
     * @param  string $privacy プライバシー HTML
     * @param  string $terms   規約 HTML
     */
    private function enableLegalWithHtml(string $privacy, string $terms): void
    {
        Setting::query()->where('key', MemberRegistrationLegalSettingKey::Enabled->value)
            ->update(['value' => '1']);
        Setting::query()->where('key', MemberRegistrationLegalSettingKey::PrivacyHtml->value)
            ->update(['value' => $privacy]);
        Setting::query()->where('key', MemberRegistrationLegalSettingKey::TermsHtml->value)
            ->update(['value' => $terms]);
    }
}
