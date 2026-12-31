import type { SettingRow } from '@/components/admin/BasicSiteSettingFields';
import {
  MEMBER_EMAIL_VERIFICATION_ENABLED_KEY,
  MEMBER_ENABLED_KEY,
  MEMBER_LOGIN_ENABLED_KEY,
  MEMBER_LOGIN_HISTORY_DISPLAY_MAX_KEY,
  MEMBER_LOGIN_HISTORY_ENABLED_KEY,
  MEMBER_LOGIN_HISTORY_MAX_ENTRIES_KEY,
  MEMBER_LOGIN_HISTORY_RETENTION_LIMITED_KEY,
  MEMBER_MAINTENANCE_ENABLED_KEY,
  MEMBER_PASSWORD_MIN_LENGTH_KEY,
  MEMBER_PASSWORD_REQUIRE_LETTER_KEY,
  MEMBER_PASSWORD_REQUIRE_NUMBER_KEY,
  MEMBER_PASSWORD_REQUIRE_SYMBOL_KEY,
  MEMBER_REGISTRATION_ENABLED_KEY,
  MEMBER_REGISTRATION_LEGAL_ENABLED_KEY,
  MEMBER_WITHDRAWAL_EMAIL_ENABLED_KEY,
} from '@/components/admin/member-settings/memberSettingKeys';
import { settingRowValue } from '@/lib/adminSettingsKeys';

/** 会員設定行から非 translatable フィールド値を読む */
export function readMemberSettingRowValues(rows: SettingRow[]) {
  return {
    memberEnabled: settingRowValue(rows, MEMBER_ENABLED_KEY, '1'),
    registrationEnabled: settingRowValue(
      rows,
      MEMBER_REGISTRATION_ENABLED_KEY,
      '1',
    ),
    loginEnabled: settingRowValue(rows, MEMBER_LOGIN_ENABLED_KEY, '1'),
    maintenanceEnabled: settingRowValue(
      rows,
      MEMBER_MAINTENANCE_ENABLED_KEY,
      '0',
    ),
    emailVerificationEnabled: settingRowValue(
      rows,
      MEMBER_EMAIL_VERIFICATION_ENABLED_KEY,
      '1',
    ),
    withdrawalEmailEnabled: settingRowValue(
      rows,
      MEMBER_WITHDRAWAL_EMAIL_ENABLED_KEY,
      '0',
    ),
    passwordMinLength: settingRowValue(
      rows,
      MEMBER_PASSWORD_MIN_LENGTH_KEY,
      '8',
    ),
    requireLetter: settingRowValue(
      rows,
      MEMBER_PASSWORD_REQUIRE_LETTER_KEY,
      '1',
    ),
    requireNumber: settingRowValue(
      rows,
      MEMBER_PASSWORD_REQUIRE_NUMBER_KEY,
      '1',
    ),
    requireSymbol: settingRowValue(
      rows,
      MEMBER_PASSWORD_REQUIRE_SYMBOL_KEY,
      '0',
    ),
    loginHistoryEnabled: settingRowValue(
      rows,
      MEMBER_LOGIN_HISTORY_ENABLED_KEY,
      '0',
    ),
    retentionLimited: settingRowValue(
      rows,
      MEMBER_LOGIN_HISTORY_RETENTION_LIMITED_KEY,
      '1',
    ),
    loginHistoryMaxEntries: settingRowValue(
      rows,
      MEMBER_LOGIN_HISTORY_MAX_ENTRIES_KEY,
      '10',
    ),
    loginHistoryDisplayMax: settingRowValue(
      rows,
      MEMBER_LOGIN_HISTORY_DISPLAY_MAX_KEY,
      '10',
    ),
    legalEnabled: settingRowValue(
      rows,
      MEMBER_REGISTRATION_LEGAL_ENABLED_KEY,
      '0',
    ),
  };
}
