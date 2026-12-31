<?php

declare(strict_types=1);

namespace App\Domain\Setting\Services;

use App\Domain\Locale\Services\PublicLocaleConfigService;
use App\Domain\Member\Policies\MemberRegistrationLegalConsent;
use App\Domain\Member\Services\MemberMaintenanceMessageTranslatableService;
use App\Domain\Member\Services\MemberRegistrationLegalTranslatableService;
use App\Domain\PublicSite\Services\FooterSettingsTranslatableService;
use App\Domain\PublicSite\Services\NavItemsTranslatableService;
use App\Domain\PublicSite\Services\SitePublicCopyTranslatableService;
use App\Domain\Setting\Dto\SettingSnapshot;
use App\Enums\MemberEmailVerificationSettingKey;
use App\Enums\MemberLoginHistorySettingKey;
use App\Enums\MemberRegistrationLegalSettingKey;
use App\Enums\PublicSiteFooterSettingKey;
use App\Support\SiteSettings;
use Illuminate\Http\Request;

/**
 * 公開可能なサイト設定のprojection
 */
final readonly class PublicSettingsService
{
    /**
     * @param SettingReadService                          $settingRead    設定読取
     * @param MemberRegistrationLegalConsent              $legalConsent   規約同意判定
     * @param MemberRegistrationLegalTranslatableService  $legalHtml      規約 HTML translatable
     * @param MemberMaintenanceMessageTranslatableService $maintenance    メンテナンス文言 translatable
     * @param NavItemsTranslatableService                 $navItems       公開ナビ label 解決
     * @param FooterSettingsTranslatableService           $footer         公開フッター translatable 解決
     * @param PublicLocaleConfigService                   $publicLocale   訪問者 locale
     * @param SitePublicCopyTranslatableService           $sitePublicCopy サイト情報の公開文言
     */
    public function __construct(
        private SettingReadService $settingRead,
        private MemberRegistrationLegalConsent $legalConsent,
        private MemberRegistrationLegalTranslatableService $legalHtml,
        private MemberMaintenanceMessageTranslatableService $maintenance,
        private NavItemsTranslatableService $navItems,
        private FooterSettingsTranslatableService $footer,
        private PublicLocaleConfigService $publicLocale,
        private SitePublicCopyTranslatableService $sitePublicCopy,
    ) {}

    /**
     * @param  Request $request HTTP リクエスト
     * @return array<string, string|null>
     */
    public function resolve(Request $request): array
    {
        $snapshot = $this->settingRead->snapshot();
        $request->attributes->set('shocotte.publicLocaleSettings', $snapshot);
        $visitorLocale = $this->publicLocale->resolveFromRequest($request);

        $settings = $this->applyVisitorLocaleResolutions(
            $this->collectPublicVisibleSettings($snapshot),
            $visitorLocale,
        );

        $memberEnabled = ($settings['member_enabled'] ?? '0') === '1';
        $historyKey = MemberLoginHistorySettingKey::Enabled->value;
        $verifyKey = MemberEmailVerificationSettingKey::Enabled->value;
        if (! $memberEnabled) {
            $settings[$historyKey] = '0';
            $settings[$verifyKey] = '0';
            $settings['member_registration_legal_required'] = '0';

            return $settings;
        }

        $settings['member_registration_legal_required'] = $this->legalConsent->isRequired($snapshot)
            ? '1'
            : '0';

        return $settings;
    }

    /**
     * public_visible な設定値を snapshot から集める
     *
     * @param  SettingSnapshot $snapshot 設定 snapshot
     * @return array<string, string|null>
     */
    private function collectPublicVisibleSettings(SettingSnapshot $snapshot): array
    {
        $settings = [];
        foreach (SiteSettings::definitions() as $key => $definition) {
            if ($definition['public_visible']) {
                $settings[$key] = $snapshot->get($key);
            }
        }

        return $settings;
    }

    /**
     * 訪問者 locale で translatable 設定を解決する
     *
     * @param  array<string, string|null> $settings      公開設定
     * @param  string                     $visitorLocale 訪問者 locale
     * @return array<string, string|null>
     *
     * @SuppressWarnings("PHPMD.CyclomaticComplexity")
     * @SuppressWarnings("PHPMD.NPathComplexity")
     */
    private function applyVisitorLocaleResolutions(
        array $settings,
        string $visitorLocale,
    ): array {
        if (array_key_exists('nav_items', $settings)) {
            $settings['nav_items'] = $this->navItems->resolveForPublic(
                $settings['nav_items'],
                $visitorLocale,
            );
        }

        foreach ([
            PublicSiteFooterSettingKey::DescriptionHtml,
            PublicSiteFooterSettingKey::CopyrightHtml,
        ] as $keyEnum) {
            $key = $keyEnum->value;
            if (! array_key_exists($key, $settings)) {
                continue;
            }

            $settings[$key] = $this->footer->resolveStoredHtml(
                $settings[$key],
                $visitorLocale,
            );
        }

        $linkColumnsKey = PublicSiteFooterSettingKey::LinkColumns->value;
        if (array_key_exists($linkColumnsKey, $settings)) {
            $settings[$linkColumnsKey] = $this->footer->resolveLinkColumnsForPublic(
                $settings[$linkColumnsKey],
                $visitorLocale,
            );
        }

        foreach ([
            MemberRegistrationLegalSettingKey::PrivacyHtml,
            MemberRegistrationLegalSettingKey::TermsHtml,
        ] as $keyEnum) {
            $key = $keyEnum->value;
            if (! array_key_exists($key, $settings)) {
                continue;
            }

            $settings[$key] = $this->legalHtml->resolveStoredHtml(
                $settings[$key],
                $visitorLocale,
            );
        }

        $maintenanceKey = MemberMaintenanceMessageTranslatableService::SETTING_KEY;
        if (array_key_exists($maintenanceKey, $settings)) {
            $settings[$maintenanceKey] = $this->maintenance->resolveStoredText(
                $settings[$maintenanceKey],
                $visitorLocale,
            );
        }

        foreach ($this->sitePublicCopy->keys() as $key) {
            if (! array_key_exists($key, $settings)) {
                continue;
            }

            $raw = $settings[$key];
            $settings[$key] = $this->sitePublicCopy->resolveStoredText(
                is_string($raw) ? $raw : null,
                $visitorLocale,
            );
        }

        return $settings;
    }
}
