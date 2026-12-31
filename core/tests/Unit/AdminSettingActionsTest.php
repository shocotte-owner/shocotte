<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Domain\Setting\Actions\UpdateAdminSettingsAction;
use App\Domain\Setting\Dto\UpdateAdminSettingsInput;
use App\Domain\Setting\Services\SettingWriteService;
use App\Enums\MemberRegistrationLegalSettingKey;
use App\Models\MemberRegistrationLegalVersion;
use App\Models\Setting;
use Illuminate\Contracts\Container\BindingResolutionException;
use Illuminate\Database\QueryException;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/**
 * 管理設定Action
 */
final class AdminSettingActionsTest extends TestCase
{
    use RefreshDatabase;

    /** 操作履歴保存に失敗した場合は設定更新もロールバックする
     *
     * @throws BindingResolutionException コンテナ解決が失敗した場合.
     */
    public function test_update_rolls_back_when_activity_log_fails(): void
    {
        $this->app->make(SettingWriteService::class)->ensureRegisteredKeysExist();

        try {
            $this->app->make(UpdateAdminSettingsAction::class)->execute(
                new UpdateAdminSettingsInput(
                    settings: ['siteName' => 'Rolled Back'],
                    requestMemberReconsent: false,
                    actorId: PHP_INT_MAX,
                ),
            );
            self::fail('QueryException was not thrown.');
        } catch (QueryException) {
            $this->assertDatabaseHas('settings', [
                'key' => 'site_name',
                'value' => 'Shocotte',
            ]);
            $this->assertDatabaseMissing('activity_logs', [
                'action' => 'settings.updated',
            ]);
        }
    }

    /** 操作履歴失敗時は規約版とmandateも含めてロールバックする */
    public function test_update_rolls_back_legal_version_when_activity_log_fails(): void
    {
        $this->app->make(SettingWriteService::class)->ensureRegisteredKeysExist();
        $enabledKey = MemberRegistrationLegalSettingKey::Enabled->value;
        $privacyKey = MemberRegistrationLegalSettingKey::PrivacyHtml->value;
        $termsKey = MemberRegistrationLegalSettingKey::TermsHtml->value;
        $mandateKey = MemberRegistrationLegalSettingKey::MandatedVersionId->value;
        Setting::query()->where('key', $enabledKey)->update(['value' => '1']);
        Setting::query()->where('key', $privacyKey)->update(['value' => '<p>Old privacy</p>']);
        Setting::query()->where('key', $termsKey)->update(['value' => '<p>Old terms</p>']);
        $versionsBefore = MemberRegistrationLegalVersion::query()->count();

        try {
            $this->app->make(UpdateAdminSettingsAction::class)->execute(
                new UpdateAdminSettingsInput(
                    settings: [
                        'memberRegistrationPrivacyHtml' => '<p>New privacy</p>',
                        'memberRegistrationTermsHtml' => '<p>New terms</p>',
                    ],
                    requestMemberReconsent: true,
                    actorId: PHP_INT_MAX,
                ),
            );
            self::fail('QueryException was not thrown.');
        } catch (QueryException) {
            self::assertSame($versionsBefore, MemberRegistrationLegalVersion::query()->count());
            $this->assertDatabaseHas('settings', ['key' => $privacyKey, 'value' => '<p>Old privacy</p>']);
            $this->assertDatabaseHas('settings', ['key' => $termsKey, 'value' => '<p>Old terms</p>']);
            $this->assertDatabaseHas('settings', ['key' => $mandateKey, 'value' => '']);
        }
    }
}
