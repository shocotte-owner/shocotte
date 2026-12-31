import type { SettingRow } from '@/components/admin/BasicSiteSettingFields';
import { MAIL_SETTING_KEYS } from '@/components/admin/mailSettingKeys';
import { CONTENT_MCP_ALLOW_PUBLISH_KEY } from '@/components/admin/mcp-settings/mcpSettingKeys';
import {
  MEMBER_EMAIL_VERIFICATION_ENABLED_KEY,
  MEMBER_ENABLED_KEY,
  MEMBER_LOGIN_ENABLED_KEY,
  MEMBER_MAINTENANCE_ENABLED_KEY,
  MEMBER_MAINTENANCE_MESSAGE_KEY,
  MEMBER_PASSWORD_MIN_LENGTH_KEY,
  MEMBER_PASSWORD_REQUIRE_LETTER_KEY,
  MEMBER_PASSWORD_REQUIRE_NUMBER_KEY,
  MEMBER_PASSWORD_REQUIRE_SYMBOL_KEY,
  MEMBER_REGISTRATION_ENABLED_KEY,
  MEMBER_WITHDRAWAL_EMAIL_ENABLED_KEY,
} from '@/components/admin/MemberSettingSection';
import { NAV_ITEMS_KEY } from '@/components/admin/NavItemsSettingSection';
import {
  PUBLIC_FALLBACK_LOCALE_KEY,
  PUBLIC_I18N_ENABLED_KEY,
  PUBLIC_LOCALES_KEY,
  PUBLIC_PRIMARY_LOCALE_KEY,
} from '@/components/admin/public-locale-settings/publicLocaleSettingKeys';
import { ACTIVE_THEME_KEY } from '@/components/admin/ThemeSettingSection';
import {
  TOP_PAGE_DISPLAY_KEY,
  TOP_PAGE_SLUG_KEY,
} from '@/components/admin/TopPageDisplaySettingSection';
import { TOP_SECTIONS_KEY } from '@/components/admin/TopSectionsSettingSection';
import {
  TOP_META_DESCRIPTION_KEY,
  TOP_META_TITLE_KEY,
} from '@/components/admin/TopSeoSettingSection';

/** 基本設定（general）に表示するキー（管理一覧の Wire key） */
export const GENERAL_SETTING_KEYS = new Set([
  'siteName',
  'siteDescription',
  'breadcrumbEnabled',
  'siteMaintenanceEnabled',
  'siteMaintenanceMessage',
]);

/** 廃止キー（DB に残っていても UI / API に出さない） */
export const DEPRECATED_SETTING_KEYS = new Set(['adminDefaultLocale']);

/** 専用セクションに分離済みの設定キー（general から除外） */
export const SPECIAL_SETTING_KEYS = new Set([
  ACTIVE_THEME_KEY,
  TOP_SECTIONS_KEY,
  TOP_PAGE_DISPLAY_KEY,
  TOP_PAGE_SLUG_KEY,
  TOP_META_TITLE_KEY,
  TOP_META_DESCRIPTION_KEY,
  NAV_ITEMS_KEY,
  MEMBER_ENABLED_KEY,
  MEMBER_REGISTRATION_ENABLED_KEY,
  MEMBER_LOGIN_ENABLED_KEY,
  MEMBER_EMAIL_VERIFICATION_ENABLED_KEY,
  MEMBER_WITHDRAWAL_EMAIL_ENABLED_KEY,
  MEMBER_MAINTENANCE_ENABLED_KEY,
  MEMBER_MAINTENANCE_MESSAGE_KEY,
  MEMBER_PASSWORD_MIN_LENGTH_KEY,
  MEMBER_PASSWORD_REQUIRE_LETTER_KEY,
  MEMBER_PASSWORD_REQUIRE_NUMBER_KEY,
  MEMBER_PASSWORD_REQUIRE_SYMBOL_KEY,
  PUBLIC_I18N_ENABLED_KEY,
  PUBLIC_LOCALES_KEY,
  PUBLIC_PRIMARY_LOCALE_KEY,
  PUBLIC_FALLBACK_LOCALE_KEY,
  ...MAIL_SETTING_KEYS,
  'siteFooterDescriptionHtml',
  'siteFooterCopyrightHtml',
  'siteFooterLinkColumns',
  CONTENT_MCP_ALLOW_PUBLISH_KEY,
]);

/**
 * 設定行からキーで値を取得
 */
export function settingRowValue(
  rows: SettingRow[],
  key: string,
  fallback = '',
): string {
  return rows.find((r) => r.key === key)?.value ?? fallback;
}

/**
 * 基本設定（general）用の行だけを返す
 */
export function filterGeneralSettingRows(rows: SettingRow[]): SettingRow[] {
  return rows.filter(
    (r) =>
      GENERAL_SETTING_KEYS.has(r.key) &&
      !SPECIAL_SETTING_KEYS.has(r.key) &&
      !DEPRECATED_SETTING_KEYS.has(r.key),
  );
}

/**
 * 保存 PUT に載せる設定行だけを返す（他セクションの値を巻き込み検証しない）
 *
 * @param rows 一覧 API の全行
 * @param keys この画面が保存する一覧の key（camel）
 */
export function pickSettingRowsForSave(
  rows: SettingRow[],
  keys: ReadonlySet<string>,
): SettingRow[] {
  return rows.filter((row) => keys.has(row.key));
}
