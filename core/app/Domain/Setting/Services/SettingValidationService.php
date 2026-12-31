<?php

declare(strict_types=1);

namespace App\Domain\Setting\Services;

use App\Domain\Mail\Services\TransactionalMailSettingsValidator;
use App\Domain\Member\Policies\MemberPasswordPolicy;
use App\Domain\Member\Policies\MemberRegistrationLegalConsent;
use App\Domain\Member\Services\MemberLoginHistoryLimits;
use App\Domain\Member\Services\MemberSettingsTranslatableValidator;
use App\Domain\PublicSite\Services\FooterSettingsTranslatableService;
use App\Domain\PublicSite\Services\NavItemsTranslatableService;
use App\Domain\PublicSite\Services\SiteMaintenanceSettingsValidator;
use App\Domain\PublicSite\Services\SitePublicCopyTranslatableService;
use App\Domain\PublicSite\Services\TopPageDisplayService;
use App\Domain\PublicSite\Services\TopPageSeoService;
use App\Domain\PublicSite\Services\TopSectionsService;
use App\Domain\Setting\Dto\SettingSnapshot;
use App\Domain\Setting\Exceptions\InvalidSettings;
use App\Domain\ThemeBuild\Services\TopHtmlCssValidationService;

/**
 * 管理設定の意味検証
 */
final readonly class SettingValidationService
{
    /**
     * @param  MemberLoginHistoryLimits            $loginHistoryLimits ログイン履歴設定
     * @param  MemberRegistrationLegalConsent      $legalConsent       規約同意設定
     * @param  MemberSettingsTranslatableValidator $memberTranslatable 会員 translatable 検証
     * @param  TransactionalMailSettingsValidator  $mailTemplates      メール文面検証
     * @param  TopSectionsService                  $topSections        TOP セクション JSON
     * @param  TopPageDisplayService               $topPageDisplay     TOP 表示モード
     * @param  TopPageSeoService                   $topPageSeo         TOP 専用 SEO
     * @param  NavItemsTranslatableService         $navItems           公開ナビ label
     * @param  FooterSettingsTranslatableService   $footer             公開フッター translatable
     * @param  SitePublicCopyTranslatableService   $sitePublicCopy     サイト情報の公開文言
     * @param  TopHtmlCssValidationService         $topHtmlCss         TOP 本文の CSS 検証
     *
     * @SuppressWarnings("PHPMD.ExcessiveParameterList")
     */
    public function __construct(
        private MemberLoginHistoryLimits $loginHistoryLimits,
        private MemberRegistrationLegalConsent $legalConsent,
        private MemberSettingsTranslatableValidator $memberTranslatable,
        private TransactionalMailSettingsValidator $mailTemplates,
        private TopSectionsService $topSections,
        private TopPageDisplayService $topPageDisplay,
        private TopPageSeoService $topPageSeo,
        private NavItemsTranslatableService $navItems,
        private FooterSettingsTranslatableService $footer,
        private SitePublicCopyTranslatableService $sitePublicCopy,
        private TopHtmlCssValidationService $topHtmlCss,
    ) {}

    /**
     * @param array<string, mixed> $settings 設定値
     * @param SettingSnapshot      $snapshot 検証基準の設定snapshot
     *
     * @throws InvalidSettings 設定が不正な場合.
     */
    public function validate(
        array $settings,
        SettingSnapshot $snapshot,
    ): void {
        $errors = [];
        foreach ([
            MemberPasswordPolicy::validateAdminSettings($settings),
            $this->loginHistoryLimits->validateAdminSettings($settings, $snapshot),
            $this->legalConsent->validateAdminSettings($settings, $snapshot),
            $this->memberTranslatable->validateAdminSettings($settings, $snapshot),
            $this->mailTemplates->validateAdminSettings($settings, $snapshot),
            $this->topSections->validateAdminSettings($settings),
            $this->topPageDisplay->validateAdminSettings($settings),
            $this->topPageSeo->validateAdminSettings($settings, $snapshot),
            $this->navItems->validateAdminSettings($settings, $snapshot),
            $this->footer->validateAdminSettings($settings, $snapshot),
            SiteMaintenanceSettingsValidator::validateAdminSettings($settings),
            AdminTwoFactorSettingsRules::validateAdminSettings($settings),
            $this->sitePublicCopy->validateAdminSettings($settings, $snapshot),
        ] as $bag) {
            foreach ($bag as $key => $messages) {
                $errors[$key] = [...($errors[$key] ?? []), ...$messages];
            }
        }

        if ($errors !== []) {
            throw new InvalidSettings($errors);
        }

        $cssErrors = $this->topHtmlCss->validateAdminSettings($settings, $snapshot);
        if ($cssErrors !== []) {
            throw new InvalidSettings($cssErrors);
        }
    }
}
