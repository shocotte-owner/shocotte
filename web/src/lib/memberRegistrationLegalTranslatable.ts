import type { SettingRow } from '@/components/admin/BasicSiteSettingFields';
import {
  MEMBER_REGISTRATION_PRIVACY_HTML_KEY,
  MEMBER_REGISTRATION_TERMS_HTML_KEY,
} from '@/components/admin/MemberRegistrationLegalSettingFields';
import { MEMBER_MAINTENANCE_MESSAGE_KEY } from '@/components/admin/member-settings/memberSettingKeys';
import { settingRowValue } from '@/lib/adminSettingsKeys';
import {
  encodeTopMetaSettingValue,
  parseStoredTranslatableWire,
} from '@/lib/topSettingsTranslatable';
import { wireToLocaleMap } from '@/lib/translatableContent';

/** 会員設定の translatable キー（規約 HTML + メンテナンスメッセージ） */
export const MEMBER_SETTINGS_TRANSLATABLE_KEYS = [
  MEMBER_MAINTENANCE_MESSAGE_KEY,
  MEMBER_REGISTRATION_PRIVACY_HTML_KEY,
  MEMBER_REGISTRATION_TERMS_HTML_KEY,
] as const;

/** privacy / terms の locale マップ */
export type MemberRegistrationLegalTextMaps = {
  privacy: Record<string, string>;
  terms: Record<string, string>;
};

/** 会員設定 translatable の locale マップ */
export type MemberSettingsTranslatableMaps = MemberRegistrationLegalTextMaps & {
  maintenance: Record<string, string>;
};

/** 保存済み文字列を locale マップへ読む */
export function parseMemberRegistrationLegalTextMap(
  raw: string | null | undefined,
  primaryLocale: string,
): Record<string, string> {
  return wireToLocaleMap(parseStoredTranslatableWire(raw ?? ''), primaryLocale);
}

/** locale マップを設定保存用文字列へ encode する */
export function encodeMemberRegistrationLegalHtmlValue(
  map: Record<string, string>,
  i18nEnabled: boolean,
  primaryLocale: string,
): string {
  return encodeTopMetaSettingValue(map, i18nEnabled, primaryLocale);
}

/**
 * 設定行から会員規約 HTML の locale マップを組み立てる
 */
export function buildMemberRegistrationLegalMapsFromRows(
  rows: SettingRow[],
  primaryLocale: string,
): MemberRegistrationLegalTextMaps {
  return {
    privacy: parseMemberRegistrationLegalTextMap(
      settingRowValue(rows, MEMBER_REGISTRATION_PRIVACY_HTML_KEY),
      primaryLocale,
    ),
    terms: parseMemberRegistrationLegalTextMap(
      settingRowValue(rows, MEMBER_REGISTRATION_TERMS_HTML_KEY),
      primaryLocale,
    ),
  };
}

/**
 * 設定行から会員設定 translatable の locale マップを組み立てる
 */
export function buildMemberSettingsTranslatableMapsFromRows(
  rows: SettingRow[],
  primaryLocale: string,
): MemberSettingsTranslatableMaps {
  return {
    ...buildMemberRegistrationLegalMapsFromRows(rows, primaryLocale),
    maintenance: parseMemberRegistrationLegalTextMap(
      settingRowValue(rows, MEMBER_MAINTENANCE_MESSAGE_KEY),
      primaryLocale,
    ),
  };
}

/**
 * 編集中 locale の privacy / terms HTML を投影する
 */
export function projectMemberRegistrationLegalHtmlFields(
  maps: MemberRegistrationLegalTextMaps,
  editLocale: string,
): { privacyHtml: string; termsHtml: string } {
  return {
    privacyHtml: maps.privacy[editLocale] ?? '',
    termsHtml: maps.terms[editLocale] ?? '',
  };
}

/**
 * locale マップ群を site_settings 保存用マップへ encode する
 */
export function encodeMemberRegistrationLegalMapsForStorage(
  maps: MemberRegistrationLegalTextMaps,
  i18nEnabled: boolean,
  primaryLocale: string,
): Record<string, string> {
  return {
    [MEMBER_REGISTRATION_PRIVACY_HTML_KEY]:
      encodeMemberRegistrationLegalHtmlValue(
        maps.privacy,
        i18nEnabled,
        primaryLocale,
      ),
    [MEMBER_REGISTRATION_TERMS_HTML_KEY]:
      encodeMemberRegistrationLegalHtmlValue(
        maps.terms,
        i18nEnabled,
        primaryLocale,
      ),
  };
}

/**
 * 会員設定 translatable を site_settings 保存用マップへ encode する
 */
export function encodeMemberSettingsTranslatableForStorage(
  maps: MemberSettingsTranslatableMaps,
  i18nEnabled: boolean,
  primaryLocale: string,
): Record<string, string> {
  return {
    ...encodeMemberRegistrationLegalMapsForStorage(
      maps,
      i18nEnabled,
      primaryLocale,
    ),
    [MEMBER_MAINTENANCE_MESSAGE_KEY]: encodeMemberRegistrationLegalHtmlValue(
      maps.maintenance,
      i18nEnabled,
      primaryLocale,
    ),
  };
}

/**
 * 指定 locale に会員規約 HTML 入力があるか
 */
export function hasMemberRegistrationLegalLocaleContent(
  maps: MemberRegistrationLegalTextMaps,
  locale: string,
): boolean {
  return (
    (maps.privacy[locale] ?? '').trim() !== '' ||
    (maps.terms[locale] ?? '').trim() !== ''
  );
}

/**
 * 指定 locale に会員設定 translatable 入力があるか
 */
export function hasMemberSettingsLocaleContent(
  maps: MemberSettingsTranslatableMaps,
  locale: string,
): boolean {
  return (
    hasMemberRegistrationLegalLocaleContent(maps, locale) ||
    (maps.maintenance[locale] ?? '').trim() !== ''
  );
}

/**
 * encode 後の canonical 文面が baseline から変わったか
 */
export function memberRegistrationLegalBodyChanged(
  current: MemberRegistrationLegalTextMaps,
  baseline: MemberRegistrationLegalTextMaps,
  i18nEnabled: boolean,
  primaryLocale: string,
): boolean {
  const currentEncoded = encodeMemberRegistrationLegalMapsForStorage(
    current,
    i18nEnabled,
    primaryLocale,
  );
  const baselineEncoded = encodeMemberRegistrationLegalMapsForStorage(
    baseline,
    i18nEnabled,
    primaryLocale,
  );

  return (
    currentEncoded[MEMBER_REGISTRATION_PRIVACY_HTML_KEY] !==
      baselineEncoded[MEMBER_REGISTRATION_PRIVACY_HTML_KEY] ||
    currentEncoded[MEMBER_REGISTRATION_TERMS_HTML_KEY] !==
      baselineEncoded[MEMBER_REGISTRATION_TERMS_HTML_KEY]
  );
}
