import type { SettingRow } from '@/components/admin/BasicSiteSettingFields';
import type { MailFields } from '@/components/admin/mail-settings/mailDrafts';
import {
  FORM_CONFIRMATION_EMAIL_FOOTER_HTML_KEY,
  FORM_CONFIRMATION_EMAIL_INTRO_HTML_KEY,
  FORM_CONFIRMATION_EMAIL_SUBJECT_KEY,
  MAIL_ACCENT_COLOR_KEY,
  MAIL_SETTING_KEYS,
  MEMBER_PASSWORD_RESET_EMAIL_ACTION_LABEL_KEY,
  MEMBER_PASSWORD_RESET_EMAIL_FOOTER_HTML_KEY,
  MEMBER_PASSWORD_RESET_EMAIL_INTRO_HTML_KEY,
  MEMBER_PASSWORD_RESET_EMAIL_SUBJECT_KEY,
  MEMBER_VERIFY_EMAIL_ACTION_LABEL_KEY,
  MEMBER_VERIFY_EMAIL_FOOTER_HTML_KEY,
  MEMBER_VERIFY_EMAIL_INTRO_HTML_KEY,
  MEMBER_VERIFY_EMAIL_SUBJECT_KEY,
  MEMBER_WITHDRAWAL_EMAIL_FOOTER_HTML_KEY,
  MEMBER_WITHDRAWAL_EMAIL_INTRO_HTML_KEY,
  MEMBER_WITHDRAWAL_EMAIL_SUBJECT_KEY,
  TRANSACTIONAL_MAIL_FOOTER_HTML_KEY,
} from '@/components/admin/mailSettingKeys';
import { settingRowValue } from '@/lib/adminSettingsKeys';
import {
  encodeTopMetaSettingValue,
  parseStoredTranslatableWire,
} from '@/lib/topSettingsTranslatable';
import { wireToLocaleMap } from '@/lib/translatableContent';

/** メール文面の translatable 設定キー（アクセント色を除く） */
export const MAIL_TRANSLATABLE_SETTING_KEYS = MAIL_SETTING_KEYS.filter(
  (key) => key !== MAIL_ACCENT_COLOR_KEY,
);

/** 設定キー → locale マップ */
export type MailTextFieldMaps = Record<string, Record<string, string>>;

/** 保存済み文字列を locale マップへ読む */
export function parseMailTextMap(
  raw: string | null | undefined,
  primaryLocale: string,
): Record<string, string> {
  return wireToLocaleMap(parseStoredTranslatableWire(raw ?? ''), primaryLocale);
}

/** locale マップを設定保存用文字列へ encode する */
export function encodeMailTextSettingValue(
  map: Record<string, string>,
  i18nEnabled: boolean,
  primaryLocale: string,
): string {
  return encodeTopMetaSettingValue(map, i18nEnabled, primaryLocale);
}

/**
 * 設定行からメール文面の locale マップを組み立てる
 */
export function buildMailTextMapsFromRows(
  rows: SettingRow[],
  primaryLocale: string,
): MailTextFieldMaps {
  const maps: MailTextFieldMaps = {};
  for (const key of MAIL_TRANSLATABLE_SETTING_KEYS) {
    maps[key] = parseMailTextMap(settingRowValue(rows, key), primaryLocale);
  }

  return maps;
}

/**
 * 編集中 locale の表示用 MailFields を投影する
 */
export function projectMailFields(
  maps: MailTextFieldMaps,
  accentColor: string,
  editLocale: string,
): MailFields {
  /** 編集中 locale の文字列を返す */
  const value = (key: string): string => maps[key]?.[editLocale] ?? '';

  return {
    accentColor,
    sharedFooterHtml: value(TRANSACTIONAL_MAIL_FOOTER_HTML_KEY),
    passwordResetSubject: value(MEMBER_PASSWORD_RESET_EMAIL_SUBJECT_KEY),
    passwordResetIntroHtml: value(MEMBER_PASSWORD_RESET_EMAIL_INTRO_HTML_KEY),
    passwordResetActionLabel: value(
      MEMBER_PASSWORD_RESET_EMAIL_ACTION_LABEL_KEY,
    ),
    passwordResetFooterHtml: value(MEMBER_PASSWORD_RESET_EMAIL_FOOTER_HTML_KEY),
    formConfirmationSubject: value(FORM_CONFIRMATION_EMAIL_SUBJECT_KEY),
    formConfirmationIntroHtml: value(FORM_CONFIRMATION_EMAIL_INTRO_HTML_KEY),
    formConfirmationFooterHtml: value(FORM_CONFIRMATION_EMAIL_FOOTER_HTML_KEY),
    verifyEmailSubject: value(MEMBER_VERIFY_EMAIL_SUBJECT_KEY),
    verifyEmailIntroHtml: value(MEMBER_VERIFY_EMAIL_INTRO_HTML_KEY),
    verifyEmailActionLabel: value(MEMBER_VERIFY_EMAIL_ACTION_LABEL_KEY),
    verifyEmailFooterHtml: value(MEMBER_VERIFY_EMAIL_FOOTER_HTML_KEY),
    withdrawalSubject: value(MEMBER_WITHDRAWAL_EMAIL_SUBJECT_KEY),
    withdrawalIntroHtml: value(MEMBER_WITHDRAWAL_EMAIL_INTRO_HTML_KEY),
    withdrawalFooterHtml: value(MEMBER_WITHDRAWAL_EMAIL_FOOTER_HTML_KEY),
  };
}

/**
 * locale マップ群を site_settings 保存用マップへ encode する
 */
export function encodeMailTextMapsForStorage(
  maps: MailTextFieldMaps,
  i18nEnabled: boolean,
  primaryLocale: string,
): Record<string, string> {
  const stored: Record<string, string> = {};
  for (const key of MAIL_TRANSLATABLE_SETTING_KEYS) {
    stored[key] = encodeMailTextSettingValue(
      maps[key] ?? {},
      i18nEnabled,
      primaryLocale,
    );
  }

  return stored;
}

/**
 * 指定 locale にメール文面入力があるか
 */
export function hasMailLocaleContent(
  maps: MailTextFieldMaps,
  locale: string,
): boolean {
  return MAIL_TRANSLATABLE_SETTING_KEYS.some(
    (key) => (maps[key]?.[locale] ?? '').trim() !== '',
  );
}
