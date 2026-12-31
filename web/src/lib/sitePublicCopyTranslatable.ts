import type { SettingRow } from '@/components/admin/SettingFieldControl';
import { settingRowValue } from '@/lib/adminSettingsKeys';
import {
  encodeTopMetaSettingValue,
  parseStoredTranslatableWire,
} from '@/lib/topSettingsTranslatable';
import { wireToLocaleMap } from '@/lib/translatableContent';
import type { TranslatableFieldMaps } from '@/lib/types';

/** サイト説明（管理 API の camelCase） */
export const SITE_DESCRIPTION_KEY = 'siteDescription';

/** 公開メンテナンスメッセージ（管理 API の camelCase） */
export const SITE_MAINTENANCE_MESSAGE_KEY = 'siteMaintenanceMessage';

/** サイト情報の言語別保存キー */
export const SITE_PUBLIC_COPY_TRANSLATABLE_KEYS = [
  SITE_DESCRIPTION_KEY,
  SITE_MAINTENANCE_MESSAGE_KEY,
] as const;

const SITE_LOCALE_INDEPENDENT_SETTING_KEYS = new Set([
  'siteName',
  'breadcrumbEnabled',
  'siteMaintenanceEnabled',
  'adminTwoFactorEnabled',
  'adminTwoFactorMethod',
]);

/** サイト名、パンくず、メンテナンスモードか */
export function isSiteLocaleIndependentSettingKey(key: string): boolean {
  return SITE_LOCALE_INDEPENDENT_SETTING_KEYS.has(key);
}

/** サイト説明か公開メンテナンスメッセージか */
export function isSitePublicCopyTranslatableKey(key: string): boolean {
  return key === SITE_DESCRIPTION_KEY || key === SITE_MAINTENANCE_MESSAGE_KEY;
}

/** 設定行からサイト説明と案内文の locale マップを組み立てる */
export function buildSitePublicCopyMapsFromRows(
  rows: SettingRow[],
  primaryLocale: string,
): TranslatableFieldMaps {
  const maps: TranslatableFieldMaps = {};
  for (const key of SITE_PUBLIC_COPY_TRANSLATABLE_KEYS) {
    maps[key] = wireToLocaleMap(
      parseStoredTranslatableWire(settingRowValue(rows, key)),
      primaryLocale,
    );
  }

  return maps;
}

/** 編集中 locale の文言を設定行の表示値へ投影する */
export function projectSitePublicCopyRows(
  rows: SettingRow[],
  maps: TranslatableFieldMaps,
  editLocale: string,
): SettingRow[] {
  return rows.map((row) => {
    if (!isSitePublicCopyTranslatableKey(row.key)) {
      return row;
    }

    return {
      ...row,
      value: maps[row.key]?.[editLocale] ?? '',
    };
  });
}

/** locale マップを設定保存用文字列へ encode する */
export function encodeSitePublicCopyValue(
  map: Record<string, string>,
  i18nEnabled: boolean,
  primaryLocale: string,
): string {
  return encodeTopMetaSettingValue(map, i18nEnabled, primaryLocale);
}

/** サイト説明と案内文を site_settings 保存用マップへ encode する */
export function encodeSitePublicCopyMapsForStorage(
  maps: TranslatableFieldMaps,
  i18nEnabled: boolean,
  primaryLocale: string,
): Record<string, string> {
  return {
    [SITE_DESCRIPTION_KEY]: encodeSitePublicCopyValue(
      maps[SITE_DESCRIPTION_KEY] ?? {},
      i18nEnabled,
      primaryLocale,
    ),
    [SITE_MAINTENANCE_MESSAGE_KEY]: encodeSitePublicCopyValue(
      maps[SITE_MAINTENANCE_MESSAGE_KEY] ?? {},
      i18nEnabled,
      primaryLocale,
    ),
  };
}
