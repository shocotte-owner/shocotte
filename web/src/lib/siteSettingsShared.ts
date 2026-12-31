/** 公開サイト設定（public_visible のキー・Wire camelCase） */
export type SiteSettings = Record<string, string | null> & {
  siteName?: string | null;
  siteDescription?: string | null;
  breadcrumbEnabled?: string | null;
  siteMaintenanceEnabled?: string | null;
  siteMaintenanceMessage?: string | null;
  activeTheme?: string | null;
  memberEnabled?: string | null;
  memberRegistrationEnabled?: string | null;
  memberLoginEnabled?: string | null;
  memberMaintenanceEnabled?: string | null;
  memberMaintenanceMessage?: string | null;
  memberPasswordMinLength?: string | null;
  memberPasswordRequireLetter?: string | null;
  memberPasswordRequireNumber?: string | null;
  memberPasswordRequireSymbol?: string | null;
  memberLoginHistoryEnabled?: string | null;
  memberRegistrationLegalEnabled?: string | null;
  memberRegistrationLegalRequired?: string | null;
  memberRegistrationPrivacyHtml?: string | null;
  memberRegistrationTermsHtml?: string | null;
  memberEmailVerificationEnabled?: string | null;
  navItems?: string | null;
  siteFooterDescriptionHtml?: string | null;
  siteFooterCopyrightHtml?: string | null;
  siteFooterLinkColumns?: string | null;
};

/** 設定値が有効（'1'）か */
export function settingFlag(value: string | null | undefined): boolean {
  return value === '1';
}

/** 公開サイト全体がメンテナンス表示か（スイッチ ON のときだけ） */
export function isSiteMaintenanceEnabled(settings: SiteSettings): boolean {
  return settingFlag(settings.siteMaintenanceEnabled);
}

/** 会員機能だけがメンテナンス中か（スイッチ ON のときだけ） */
export function isMemberMaintenanceEnabled(settings: SiteSettings): boolean {
  return (
    settingFlag(settings.memberEnabled) &&
    settingFlag(settings.memberMaintenanceEnabled)
  );
}

/** 会員ログインが利用可能か */
export function isMemberLoginAvailable(settings: SiteSettings): boolean {
  return (
    settingFlag(settings.memberEnabled) &&
    settingFlag(settings.memberLoginEnabled) &&
    !isMemberMaintenanceEnabled(settings)
  );
}

/** 会員登録が利用可能か */
export function isMemberRegistrationAvailable(settings: SiteSettings): boolean {
  return (
    settingFlag(settings.memberEnabled) &&
    settingFlag(settings.memberRegistrationEnabled) &&
    !isMemberMaintenanceEnabled(settings)
  );
}
