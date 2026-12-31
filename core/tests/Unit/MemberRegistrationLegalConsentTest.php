<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Domain\Member\Policies\MemberRegistrationLegalConsent;
use App\Domain\Member\Services\MemberRegistrationLegalConsentPersister;
use App\Domain\Member\Services\MemberRegistrationLegalTranslatableService;
use App\Domain\Setting\Services\SettingWriteService;
use App\Enums\MemberRegistrationLegalSettingKey;
use App\Enums\RoleSlug;
use App\Models\MemberRegistrationLegalVersion;
use App\Models\Setting;
use App\Models\User;
use Illuminate\Contracts\Container\BindingResolutionException;
use Illuminate\Foundation\Testing\RefreshDatabase;
use JsonException;
use Tests\TestCase;

/** 会員登録規約同意の判定・版スナップショット */
final class MemberRegistrationLegalConsentTest extends TestCase
{
    use RefreshDatabase;

    /** {@inheritDoc} */
    protected function setUp(): void
    {
        parent::setUp();
        (new SettingWriteService)->ensureRegisteredKeysExist();
    }

    /** 空 HTML / OFF 時は必須にならない */
    public function test_is_required_is_false_when_disabled_or_html_empty(): void
    {
        self::assertFalse($this->app->make(MemberRegistrationLegalConsent::class)->isRequired());

        Setting::query()->where('key', MemberRegistrationLegalSettingKey::Enabled->value)
            ->update(['value' => '1']);

        self::assertFalse($this->app->make(MemberRegistrationLegalConsent::class)->isRequired());
        self::assertFalse(MemberRegistrationLegalConsent::hasSubstantiveHtml('<p> </p>'));
        self::assertFalse(MemberRegistrationLegalConsent::hasSubstantiveHtml(''));
    }

    /** 両 HTML が実質非空かつ表示 ON なら必須 */
    public function test_is_required_is_true_with_substantive_html(): void
    {
        $this->enableLegalWithHtml('<p>Privacy</p>', '<p>Terms</p>');

        self::assertTrue($this->app->make(MemberRegistrationLegalConsent::class)->isRequired());
        self::assertTrue(MemberRegistrationLegalConsent::hasSubstantiveHtml('<p>Privacy</p>'));
    }

    /** 同一文面なら版を再利用する */
    public function test_persister_reuses_matching_latest_version(): void
    {
        $this->enableLegalWithHtml('<p>Privacy</p>', '<p>Terms</p>');

        $existing = MemberRegistrationLegalVersion::query()->create([
            'effective_at' => now()->subDay(),
            'privacy_html' => '<p>Privacy</p>',
            'terms_html' => '<p>Terms</p>',
        ]);

        $user = User::factory()->create(['role' => RoleSlug::Customer->value]);
        $this->app->make(MemberRegistrationLegalConsentPersister::class)->recordForNewMember($user);

        $user->refresh();
        self::assertSame($existing->id, $user->member_registration_legal_version_id);
        self::assertNotNull($user->member_registration_legal_consented_at);
        self::assertSame(1, MemberRegistrationLegalVersion::query()->count());
    }

    /** 文面が変わっていれば新版を作る */
    public function test_persister_creates_new_version_when_html_changed(): void
    {
        MemberRegistrationLegalVersion::query()->create([
            'effective_at' => now()->subDay(),
            'privacy_html' => '<p>Old privacy</p>',
            'terms_html' => '<p>Old terms</p>',
        ]);

        $this->enableLegalWithHtml('<p>New privacy</p>', '<p>New terms</p>');

        $user = User::factory()->create(['role' => RoleSlug::Customer->value]);
        $this->app->make(MemberRegistrationLegalConsentPersister::class)->recordForNewMember($user);

        $user->refresh();
        self::assertSame(2, MemberRegistrationLegalVersion::query()->count());
        self::assertSame(
            '<p>New privacy</p>',
            $user->memberRegistrationLegalVersion?->privacy_html,
        );
    }

    /**
     * 公開多言語 ON 時は版に canonical マップを保存する
     *
     * @throws JsonException JSON encode failed.
     * @throws BindingResolutionException コンテナ解決に失敗した場合.
     */
    public function test_persister_stores_canonical_locale_map_when_i18n_enabled(): void
    {
        $this->enablePublicI18n();
        $privacy = json_encode([
            'ja' => '<p>日本語プライバシー</p>',
            'en' => '<p>English privacy</p>',
        ], JSON_THROW_ON_ERROR);
        $terms = json_encode([
            'ja' => '<p>日本語規約</p>',
            'en' => '<p>English terms</p>',
        ], JSON_THROW_ON_ERROR);
        $this->enableLegalWithHtml($privacy, $terms);

        $user = User::factory()->create(['role' => RoleSlug::Customer->value]);
        $this->app->make(MemberRegistrationLegalConsentPersister::class)->recordForNewMember($user);

        $canonical = $this->app->make(MemberRegistrationLegalTranslatableService::class)
            ->canonicalStoredSnapshot($privacy);
        $user->refresh();
        self::assertSame($canonical, $user->memberRegistrationLegalVersion?->privacy_html);
        self::assertStringStartsWith('{', $user->memberRegistrationLegalVersion?->privacy_html ?? '');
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
