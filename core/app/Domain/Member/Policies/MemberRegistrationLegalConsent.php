<?php

declare(strict_types=1);

namespace App\Domain\Member\Policies;

use App\Domain\Mail\Support\TransactionalMailHtml;
use App\Domain\Member\Services\MemberRegistrationLegalTranslatableService;
use App\Domain\Setting\Dto\SettingSnapshot;
use App\Domain\Setting\Services\SettingReadService;
use App\Enums\MemberRegistrationLegalSettingKey;

/**
 * 会員登録フォームでの規約・プライバシー同意が必須かどうか
 */
final readonly class MemberRegistrationLegalConsent
{
    /**
     * @param  SettingReadService                         $settingRead  設定読取
     * @param  MemberSiteFlags                            $siteFlags    会員機能フラグ
     * @param  MemberRegistrationLegalTranslatableService $translatable 規約 HTML translatable
     */
    public function __construct(
        private SettingReadService $settingRead,
        private MemberSiteFlags $siteFlags,
        private MemberRegistrationLegalTranslatableService $translatable,
    ) {}

    /**
     * HTML に本文相当があるか（空タグ・空白のみは false）
     *
     * @param  string $html HTML
     */
    public static function hasSubstantiveHtml(string $html): bool
    {
        return TransactionalMailHtml::visibleText($html) !== '';
    }

    /**
     * 会員登録時に同意チェックが必須か
     *
     * 会員 ON・登録 ON・表示 ON・両本文が実質非空
     *
     * @param SettingSnapshot|null $snapshot 設定snapshot
     */
    public function isRequired(?SettingSnapshot $snapshot = null): bool
    {
        if (! $this->siteFlags->isEnabled($snapshot)) {
            return false;
        }

        if (! $this->siteFlags->isRegistrationEnabled($snapshot)) {
            return false;
        }

        if ($this->setting(
            MemberRegistrationLegalSettingKey::Enabled->value,
            MemberRegistrationLegalSettingKey::Enabled->configuredDefault() ?? '0',
            $snapshot,
        ) !== '1') {
            return false;
        }

        $privacy = $this->translatable->resolvePrimaryStoredHtml(
            $this->setting(
                MemberRegistrationLegalSettingKey::PrivacyHtml->value,
                '',
                $snapshot,
            ),
        );
        $terms = $this->translatable->resolvePrimaryStoredHtml(
            $this->setting(
                MemberRegistrationLegalSettingKey::TermsHtml->value,
                '',
                $snapshot,
            ),
        );

        return self::hasSubstantiveHtml($privacy) && self::hasSubstantiveHtml($terms);
    }

    /**
     * 管理画面保存時の設定検証
     *
     * @param  array<string, mixed> $settings 正規化済み settings マップ
     * @param  SettingSnapshot|null $snapshot 検証基準の設定snapshot
     * @return array<string, list<string>>
     */
    public function validateAdminSettings(
        array $settings,
        ?SettingSnapshot $snapshot = null,
    ): array {
        $flagError = self::validateEnabledFlag($settings);
        if ($flagError !== []) {
            return $flagError;
        }

        if (! self::touchesLegalSettings($settings) || ! $this->willBeEnabled($settings, $snapshot)) {
            return [];
        }

        return $this->validateSubstantiveHtmlBodies($settings, $snapshot);
    }

    /**
     * enabled フラグが不正ならエラーを返す
     *
     * @param  array<string, mixed> $settings 正規化済み settings マップ
     * @return array<string, list<string>>
     */
    private static function validateEnabledFlag(array $settings): array
    {
        $enabledKey = MemberRegistrationLegalSettingKey::Enabled->value;
        if (! array_key_exists($enabledKey, $settings)) {
            return [];
        }

        $enabled = (string) $settings[$enabledKey];
        if ($enabled === '0' || $enabled === '1') {
            return [];
        }

        return [
            $enabledKey => [__('admin.member_registration_legal.admin_flag_invalid')],
        ];
    }

    /**
     * 今回の保存が規約関連キーに触れているか
     *
     * @param  array<string, mixed> $settings 正規化済み settings マップ
     */
    private static function touchesLegalSettings(array $settings): bool
    {
        return array_key_exists(MemberRegistrationLegalSettingKey::Enabled->value, $settings)
            || array_key_exists(MemberRegistrationLegalSettingKey::PrivacyHtml->value, $settings)
            || array_key_exists(MemberRegistrationLegalSettingKey::TermsHtml->value, $settings);
    }

    /**
     * 保存後に表示 ON になるか（リクエスト優先、なければ DB）
     *
     * @param  array<string, mixed> $settings 正規化済み settings マップ
     * @param  SettingSnapshot|null $snapshot 検証基準の設定snapshot
     */
    private function willBeEnabled(
        array $settings,
        ?SettingSnapshot $snapshot = null,
    ): bool {
        $enabledKey = MemberRegistrationLegalSettingKey::Enabled->value;
        if (array_key_exists($enabledKey, $settings)) {
            return (string) $settings[$enabledKey] === '1';
        }

        return $this->setting(
            $enabledKey,
            MemberRegistrationLegalSettingKey::Enabled->configuredDefault() ?? '0',
            $snapshot,
        ) === '1';
    }

    /**
     * 両 HTML が実質非空か（リクエスト優先、なければ DB）
     *
     * @param  array<string, mixed> $settings 正規化済み settings マップ
     * @param  SettingSnapshot|null $snapshot 検証基準の設定snapshot
     * @return array<string, list<string>>
     */
    private function validateSubstantiveHtmlBodies(
        array $settings,
        ?SettingSnapshot $snapshot = null,
    ): array {
        $errors = [];
        foreach ([
            MemberRegistrationLegalSettingKey::PrivacyHtml,
            MemberRegistrationLegalSettingKey::TermsHtml,
        ] as $htmlKey) {
            $key = $htmlKey->value;
            $html = array_key_exists($key, $settings)
                ? $this->translatable->resolveWirePrimary($settings[$key])
                : $this->translatable->resolvePrimaryStoredHtml(
                    $this->setting($key, '', $snapshot),
                );

            if (! self::hasSubstantiveHtml($html)) {
                $errors[$key] = [__('admin.member_registration_legal.html_required')];
            }
        }

        return $errors;
    }

    /**
     * 設定値を読取境界から取得する
     *
     * @param string               $key      設定キー
     * @param string|null          $default  既定値
     * @param SettingSnapshot|null $snapshot 設定snapshot
     */
    private function setting(
        string $key,
        ?string $default = null,
        ?SettingSnapshot $snapshot = null,
    ): ?string {
        if ($snapshot !== null) {
            return $snapshot->get($key, $default);
        }

        return $this->settingRead->value($key, $default);
    }
}
