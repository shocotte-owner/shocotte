<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Domain\Locale\Enums\PublicLocaleCookie;
use App\Domain\Setting\Services\SettingReadService;
use App\Domain\Setting\Services\SettingWriteService;
use App\Enums\MemberRegistrationLegalSettingKey;
use App\Enums\RoleSlug;
use App\Models\MemberRegistrationLegalVersion;
use App\Models\Setting;
use App\Models\User;
use Illuminate\Contracts\Container\BindingResolutionException;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Testing\TestResponse;
use JsonException;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

/** 規約再同意 API・mandate 管理 */
final class MemberRegistrationLegalReconsentHttpTest extends TestCase
{
    use RefreshDatabase;

    /** {@inheritDoc} */
    protected function setUp(): void
    {
        parent::setUp();
        (new SettingWriteService)->ensureRegisteredKeysExist();
    }

    /**
     * Cookie 付き POST JSON
     *
     * @param string               $uri    リクエスト URI
     * @param array<string, mixed> $data   ボディ
     * @param string               $locale Cookie locale
     */
    private function postJsonWithVisitorLocale(
        string $uri,
        array $data,
        string $locale,
    ): TestResponse {
        return $this->call(
            'POST',
            $uri,
            $data,
            [PublicLocaleCookie::Visitor->value => $locale],
            [],
            ['HTTP_ACCEPT' => 'application/json'],
        );
    }

    /**
     * Cookie 付き GET JSON
     *
     * @param string $uri    リクエスト URI
     * @param string $locale Cookie locale
     */
    private function getJsonWithVisitorLocale(string $uri, string $locale): TestResponse
    {
        return $this->call(
            'GET',
            $uri,
            [],
            [PublicLocaleCookie::Visitor->value => $locale],
            [],
            ['HTTP_ACCEPT' => 'application/json'],
        );
    }

    /** 管理 PUT で本文変更 + 再同意フラグなら mandate 発効 */
    public function test_admin_settings_mandate_on_reconsent_request(): void
    {
        $this->enableLegalRequired();
        Sanctum::actingAs(User::factory()->admin()->create());

        $this->putJson('/api/admin/settings', [
            'settings' => [
                'memberRegistrationPrivacyHtml' => '<p>Updated privacy</p>',
                'memberRegistrationTermsHtml' => '<p>Terms</p>',
                'memberRegistrationLegalEnabled' => '1',
            ],
            'memberRegistrationLegalRequestMemberReconsent' => true,
        ])->assertOk();

        $mandateId = $this->app->make(SettingReadService::class)
            ->value(MemberRegistrationLegalSettingKey::MandatedVersionId->value, '');
        self::assertNotSame('', (string) $mandateId);
        self::assertSame(1, MemberRegistrationLegalVersion::query()->count());
    }

    /** 要再同意会員の login / profile / me にフィールドが載る */
    public function test_login_and_me_expose_reconsent_fields(): void
    {
        $version = $this->createVersionAndMandate();
        $member = User::factory()->create([
            'role' => RoleSlug::Customer->value,
            'email' => 'reconsent@example.com',
            'password' => 'password123',
            'member_registration_legal_version_id' => null,
        ]);

        $login = $this->postJson('/api/member/login', [
            'email' => 'reconsent@example.com',
            'password' => 'password123',
        ])->assertOk();

        $login->assertJsonPath('user.memberRegistrationLegalReconsentRequired', true);
        $login->assertJsonPath('user.memberRegistrationLegalMandatedVersion.id', $version->id);

        $this->getJson('/api/member/profile')
            ->assertOk()
            ->assertJsonPath('memberRegistrationLegalReconsentRequired', true)
            ->assertJsonPath('memberRegistrationLegalMandatedVersion.id', $version->id);

        $this->getJson('/api/auth/me')
            ->assertOk()
            ->assertJsonPath('user.memberRegistrationLegalReconsentRequired', true);

        unset($member);
    }

    /** agree なしは 422 */
    public function test_consent_requires_agrees(): void
    {
        $this->createVersionAndMandate();
        Sanctum::actingAs(User::factory()->create([
            'role' => RoleSlug::Customer->value,
            'member_registration_legal_version_id' => null,
        ]));

        $this->postJson('/api/member/registration-legal-consent', [])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['agreePrivacy', 'agreeTerms']);
    }

    /** agree ありで 200・version 更新・フラグ false */
    public function test_consent_records_mandate_version(): void
    {
        $version = $this->createVersionAndMandate();
        $member = User::factory()->create([
            'role' => RoleSlug::Customer->value,
            'member_registration_legal_version_id' => null,
        ]);
        Sanctum::actingAs($member);

        $this->postJson('/api/member/registration-legal-consent', [
            'agreePrivacy' => '1',
            'agreeTerms' => '1',
        ])->assertOk()
            ->assertJsonPath('ok', true)
            ->assertJsonPath('user.memberRegistrationLegalReconsentRequired', false);

        $member->refresh();
        self::assertSame($version->id, $member->member_registration_legal_version_id);
        self::assertNotNull($member->member_registration_legal_consented_at);
    }

    /** 再同意が不要なら422を返す */
    public function test_consent_returns_422_when_reconsent_is_unavailable(): void
    {
        Sanctum::actingAs(User::factory()->create(['role' => RoleSlug::Customer->value]));

        $this->postJson('/api/member/registration-legal-consent', [
            'agreePrivacy' => '1',
            'agreeTerms' => '1',
        ])->assertUnprocessable()
            ->assertJsonPath('message', '現在、再同意の必要はありません。');
    }

    /**
     * 公開多言語 ON 時は mandate 版 HTML を訪問者 locale で解決して返す
     *
     * @throws JsonException JSON encode failed.
     */
    public function test_mandated_version_resolves_html_by_visitor_locale(): void
    {
        $this->enablePublicI18n();
        $privacyCanonical = json_encode([
            'ja' => '<p>日本語プライバシー</p>',
            'en' => '<p>English privacy</p>',
        ], JSON_THROW_ON_ERROR);
        $termsCanonical = json_encode([
            'ja' => '<p>日本語規約</p>',
            'en' => '<p>English terms</p>',
        ], JSON_THROW_ON_ERROR);

        $version = MemberRegistrationLegalVersion::query()->create([
            'effective_at' => now(),
            'privacy_html' => $privacyCanonical,
            'terms_html' => $termsCanonical,
        ]);
        $this->enableLegalRequired($privacyCanonical, $termsCanonical);
        Setting::query()->where('key', MemberRegistrationLegalSettingKey::MandatedVersionId->value)
            ->update(['value' => (string) $version->id]);

        User::factory()->create([
            'role' => RoleSlug::Customer->value,
            'email' => 'locale-reconsent@example.com',
            'password' => 'password123',
            'member_registration_legal_version_id' => null,
        ]);

        $login = $this->postJsonWithVisitorLocale(
            '/api/member/login',
            [
                'email' => 'locale-reconsent@example.com',
                'password' => 'password123',
            ],
            'en',
        )->assertOk();

        $login->assertJsonPath(
            'user.memberRegistrationLegalMandatedVersion.privacyHtml',
            '<p>English privacy</p>',
        );
        $login->assertJsonPath(
            'user.memberRegistrationLegalMandatedVersion.termsHtml',
            '<p>English terms</p>',
        );

        Sanctum::actingAs(User::query()->where('email', 'locale-reconsent@example.com')->firstOrFail());

        $this->getJsonWithVisitorLocale('/api/member/profile', 'en')
            ->assertOk()
            ->assertJsonPath(
                'memberRegistrationLegalMandatedVersion.privacyHtml',
                '<p>English privacy</p>',
            );
    }

    /**
     * 単言語 string 版は従来どおりそのまま返す（後方互換）
     */
    public function test_mandated_version_legacy_plain_string_remains_compatible(): void
    {
        $version = $this->createVersionAndMandate();
        User::factory()->create([
            'role' => RoleSlug::Customer->value,
            'email' => 'legacy-reconsent@example.com',
            'password' => 'password123',
            'member_registration_legal_version_id' => null,
        ]);

        $this->postJson('/api/member/login', [
            'email' => 'legacy-reconsent@example.com',
            'password' => 'password123',
        ])
            ->assertOk()
            ->assertJsonPath(
                'user.memberRegistrationLegalMandatedVersion.privacyHtml',
                '<p>Privacy</p>',
            )
            ->assertJsonPath(
                'user.memberRegistrationLegalMandatedVersion.termsHtml',
                '<p>Terms</p>',
            );

        unset($version);
    }

    /**
     * 1 locale だけ変更でも mandate 発効する（canonical 全体比較）
     *
     * @throws JsonException JSON encode failed.
     * @throws BindingResolutionException コンテナ解決に失敗した場合.
     */
    public function test_admin_mandate_on_single_locale_change_in_map(): void
    {
        $this->enablePublicI18n();
        $this->enableLegalRequired(
            json_encode([
                'ja' => '<p>日本語プライバシー</p>',
                'en' => '<p>English privacy</p>',
            ], JSON_THROW_ON_ERROR),
            json_encode([
                'ja' => '<p>日本語規約</p>',
                'en' => '<p>English terms</p>',
            ], JSON_THROW_ON_ERROR),
        );
        Sanctum::actingAs(User::factory()->admin()->create());

        $this->putJson('/api/admin/settings', [
            'settings' => [
                'memberRegistrationPrivacyHtml' => json_encode([
                    'ja' => '<p>日本語プライバシー</p>',
                    'en' => '<p>Updated English privacy</p>',
                ], JSON_THROW_ON_ERROR),
            ],
            'memberRegistrationLegalRequestMemberReconsent' => true,
        ])->assertOk();

        $mandateId = $this->app->make(SettingReadService::class)
            ->value(MemberRegistrationLegalSettingKey::MandatedVersionId->value, '');
        self::assertNotSame('', (string) $mandateId);
        $version = MemberRegistrationLegalVersion::query()->find((int) $mandateId);
        self::assertNotNull($version);
        self::assertStringContainsString('Updated English privacy', $version->privacy_html);
    }

    /**
     * 規約必須を ON にする
     *
     * @param string $privacy プライバシー HTML
     * @param string $terms   規約 HTML
     */
    private function enableLegalRequired(
        string $privacy = '<p>Privacy</p>',
        string $terms = '<p>Terms</p>',
    ): void {
        Setting::query()->where('key', MemberRegistrationLegalSettingKey::Enabled->value)
            ->update(['value' => '1']);
        Setting::query()->where('key', MemberRegistrationLegalSettingKey::PrivacyHtml->value)
            ->update(['value' => $privacy]);
        Setting::query()->where('key', MemberRegistrationLegalSettingKey::TermsHtml->value)
            ->update(['value' => $terms]);
    }

    /** 版を作り mandate にセット */
    private function createVersionAndMandate(): MemberRegistrationLegalVersion
    {
        $this->enableLegalRequired();
        $version = MemberRegistrationLegalVersion::query()->create([
            'effective_at' => now(),
            'privacy_html' => '<p>Privacy</p>',
            'terms_html' => '<p>Terms</p>',
        ]);
        Setting::query()->where('key', MemberRegistrationLegalSettingKey::MandatedVersionId->value)
            ->update(['value' => (string) $version->id]);

        return $version;
    }
}
