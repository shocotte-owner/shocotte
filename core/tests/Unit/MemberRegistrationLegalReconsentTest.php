<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Domain\Member\Actions\RecordMemberRegistrationLegalConsentAction;
use App\Domain\Member\Exceptions\MemberRegistrationLegalConsentUnavailable;
use App\Domain\Member\Policies\MemberRegistrationLegalReconsentState;
use App\Domain\Member\Services\MemberProfileService;
use App\Domain\Member\Services\MemberRegistrationLegalConsentService;
use App\Domain\Member\Services\MemberRegistrationLegalMandateAfterAdminSave;
use App\Domain\Member\Services\MemberRegistrationLegalTranslatableService;
use App\Domain\Setting\Services\SettingReadService;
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

/** 規約再同意・mandate */
final class MemberRegistrationLegalReconsentTest extends TestCase
{
    use RefreshDatabase;

    /** {@inheritDoc} */
    protected function setUp(): void
    {
        parent::setUp();
        (new SettingWriteService)->ensureRegisteredKeysExist();
    }

    /** 同版同意済みなら再同意不要 */
    public function test_member_needs_reconsent_false_when_already_on_mandate(): void
    {
        $version = $this->createVersionAndMandate();
        $user = User::factory()->create([
            'role' => RoleSlug::Customer->value,
            'member_registration_legal_version_id' => $version->id,
        ]);

        self::assertFalse(
            $this->app->make(MemberRegistrationLegalReconsentState::class)
                ->memberNeedsReconsent($user),
        );
    }

    /** null 同意版なら再同意必要 */
    public function test_member_needs_reconsent_true_when_version_null(): void
    {
        $this->enableLegalRequired();
        $this->createVersionAndMandate();
        $user = User::factory()->unnamed()->create([
            'role' => RoleSlug::Customer->value,
            'member_registration_legal_version_id' => null,
        ]);

        self::assertTrue(
            $this->app->make(MemberRegistrationLegalReconsentState::class)
                ->memberNeedsReconsent($user),
        );
    }

    /** 本文未変更なら mandate しない */
    public function test_mandate_noop_when_body_unchanged(): void
    {
        $this->enableLegalRequired();
        $snapshot = $this->app->make(SettingReadService::class)->snapshot();

        app(MemberRegistrationLegalMandateAfterAdminSave::class)->runAfterPersist(
            $snapshot,
            $snapshot,
            true,
        );

        self::assertSame(
            '',
            (string) $this->settingValue(MemberRegistrationLegalSettingKey::MandatedVersionId->value, ''),
        );
        self::assertSame(0, MemberRegistrationLegalVersion::query()->count());
    }

    /** 本文変更 + チェックで新版と mandate ID */
    public function test_mandate_creates_version_when_changed_and_requested(): void
    {
        $this->enableLegalRequired();
        $before = $this->app->make(SettingReadService::class)->snapshot();

        Setting::query()->where('key', MemberRegistrationLegalSettingKey::PrivacyHtml->value)
            ->update(['value' => '<p>New privacy</p>']);
        $after = $this->app->make(SettingReadService::class)->snapshot();

        app(MemberRegistrationLegalMandateAfterAdminSave::class)->runAfterPersist(
            $before,
            $after,
            true,
        );

        $mandateId = $this->settingValue(MemberRegistrationLegalSettingKey::MandatedVersionId->value, '');
        self::assertNotSame('', $mandateId);
        self::assertSame(1, MemberRegistrationLegalVersion::query()->count());
        self::assertSame(
            '<p>New privacy</p>',
            MemberRegistrationLegalVersion::query()->find((int) $mandateId)?->privacy_html,
        );
    }

    /** isRequired false なら mandate をクリア */
    public function test_mandate_clears_when_legal_not_required(): void
    {
        Setting::query()->where('key', MemberRegistrationLegalSettingKey::MandatedVersionId->value)
            ->update(['value' => '99']);
        Setting::query()->where('key', MemberRegistrationLegalSettingKey::Enabled->value)
            ->update(['value' => '0']);
        $snapshot = $this->app->make(SettingReadService::class)->snapshot();

        app(MemberRegistrationLegalMandateAfterAdminSave::class)->runAfterPersist(
            $snapshot,
            $snapshot,
            true,
        );

        self::assertSame(
            '',
            (string) $this->settingValue(MemberRegistrationLegalSettingKey::MandatedVersionId->value, ''),
        );
    }

    /**
     * 1 locale だけ変わっても canonical 比較で mandate 発効する
     *
     * @throws JsonException JSON encode failed.
     * @throws BindingResolutionException コンテナ解決に失敗した場合.
     */
    public function test_mandate_on_single_locale_change_in_translatable_map(): void
    {
        $this->enablePublicI18n();
        $privacy = json_encode([
            'ja' => '<p>日本語</p>',
            'en' => '<p>English</p>',
        ], JSON_THROW_ON_ERROR);
        $terms = json_encode([
            'ja' => '<p>規約</p>',
            'en' => '<p>Terms</p>',
        ], JSON_THROW_ON_ERROR);
        $this->enableLegalRequired($privacy, $terms);
        $before = $this->app->make(SettingReadService::class)->snapshot();

        $privacyAfter = json_encode([
            'ja' => '<p>日本語</p>',
            'en' => '<p>Updated English</p>',
        ], JSON_THROW_ON_ERROR);
        Setting::query()->where('key', MemberRegistrationLegalSettingKey::PrivacyHtml->value)
            ->update(['value' => $privacyAfter]);
        $after = $this->app->make(SettingReadService::class)->snapshot();

        app(MemberRegistrationLegalMandateAfterAdminSave::class)->runAfterPersist(
            $before,
            $after,
            true,
        );

        $mandateId = $this->settingValue(MemberRegistrationLegalSettingKey::MandatedVersionId->value, '');
        self::assertNotSame('', $mandateId);
        $version = MemberRegistrationLegalVersion::query()->find((int) $mandateId);
        self::assertNotNull($version);
        self::assertSame(
            $this->app->make(MemberRegistrationLegalTranslatableService::class)
                ->canonicalStoredSnapshot($privacyAfter),
            $version->privacy_html,
        );
    }

    /**
     * 公開多言語 ON 時は版に canonical マップを保存する
     *
     * @throws JsonException JSON encode failed.
     * @throws BindingResolutionException コンテナ解決に失敗した場合.
     */
    public function test_mandate_stores_canonical_locale_map_when_i18n_enabled(): void
    {
        $this->enablePublicI18n();
        $privacy = json_encode(['ja' => '<p>新プライバシー</p>', 'en' => '<p>New</p>'], JSON_THROW_ON_ERROR);
        $terms = json_encode(['ja' => '<p>規約</p>', 'en' => '<p>Terms</p>'], JSON_THROW_ON_ERROR);
        $this->enableLegalRequired('<p>Privacy</p>', '<p>Terms</p>');
        $before = $this->app->make(SettingReadService::class)->snapshot();

        Setting::query()->where('key', MemberRegistrationLegalSettingKey::PrivacyHtml->value)
            ->update(['value' => $privacy]);
        Setting::query()->where('key', MemberRegistrationLegalSettingKey::TermsHtml->value)
            ->update(['value' => $terms]);
        $after = $this->app->make(SettingReadService::class)->snapshot();

        app(MemberRegistrationLegalMandateAfterAdminSave::class)->runAfterPersist(
            $before,
            $after,
            true,
        );

        $mandateId = $this->settingValue(MemberRegistrationLegalSettingKey::MandatedVersionId->value, '');
        $version = MemberRegistrationLegalVersion::query()->find((int) $mandateId);
        self::assertNotNull($version);
        self::assertStringStartsWith('{', $version->privacy_html);
        self::assertSame(
            $this->app->make(MemberRegistrationLegalTranslatableService::class)
                ->canonicalStoredSnapshot($privacy),
            $version->privacy_html,
        );
    }

    /** ActionはService経由でmandate版への同意を記録する */
    public function test_record_consent_action_updates_member_via_service(): void
    {
        $version = $this->createVersionAndMandate();
        $user = User::factory()->create([
            'role' => RoleSlug::Customer->value,
            'member_registration_legal_version_id' => null,
        ]);
        $action = new RecordMemberRegistrationLegalConsentAction(
            $this->app->make(MemberRegistrationLegalConsentService::class),
            $this->app->make(MemberProfileService::class),
        );

        $result = $action->execute($user);

        self::assertSame($version->id, $result->user->member_registration_legal_version_id);
        self::assertNotNull($result->user->member_registration_legal_consented_at);
        self::assertFalse($result->reconsentRequired);
    }

    /** 再同意が不要なら専用Domain例外を投げる */
    public function test_record_consent_action_rejects_when_reconsent_is_unavailable(): void
    {
        $user = User::factory()->create(['role' => RoleSlug::Customer->value]);
        $action = new RecordMemberRegistrationLegalConsentAction(
            $this->app->make(MemberRegistrationLegalConsentService::class),
            $this->app->make(MemberProfileService::class),
        );

        $this->expectException(MemberRegistrationLegalConsentUnavailable::class);

        $action->execute($user);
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

    /**
     * 設定値を読取サービス経由で取得する
     *
     * @param string      $key     設定キー
     * @param string|null $default 既定値
     *
     * @throws BindingResolutionException コンテナ解決に失敗した場合.
     */
    private function settingValue(string $key, ?string $default = null): ?string
    {
        return $this->app->make(SettingReadService::class)->value($key, $default);
    }
}
