'use client';

import { MEMBER_SETTING_SAVE_KEYS } from '@/components/admin/member-settings/memberSettingKeys';
import { readMemberSettingRowValues } from '@/components/admin/member-settings/memberSettingRowValues';
import { useAdminSettingsFormShell } from '@/hooks/useAdminSettingsFormShell';
import { useMemberRegistrationLegalTranslatableState } from '@/hooks/useMemberRegistrationLegalTranslatableState';
import { settingRowValue } from '@/lib/adminSettingsKeys';
import { encodeMemberSettingsTranslatableForStorage } from '@/lib/memberRegistrationLegalTranslatable';
import type React from 'react';
import { useEffect, useState } from 'react';

/** 会員設定フォームの load / draft / 保存 */
export function useMemberSettingsForm() {
  const shell = useAdminSettingsFormShell();
  const { locale, rows, settingsLoading, contentRevision, clearErrors } = shell;

  const translatable = useMemberRegistrationLegalTranslatableState({
    rows,
    loading: settingsLoading,
    contentRevision,
    primaryLocale: locale.primaryLocale,
    editLocale: locale.editLocale,
    i18nEnabled: locale.i18nEnabled,
    clearErrors,
  });

  const [saveExtras, setSaveExtras] = useState<Record<string, unknown>>({});
  const [requestReconsent, setRequestReconsent] = useState(false);

  useEffect(() => {
    setSaveExtras({});
    setRequestReconsent(false);
  }, [contentRevision]);

  /** 再同意フラグを settings 外 payload に載せる */
  function onRequestReconsentChange(request: boolean) {
    setRequestReconsent(request);
    setSaveExtras(
      request ? { memberRegistrationLegalRequestMemberReconsent: true } : {},
    );
  }

  /** 会員設定を encode して保存する（自セクションキーのみ） */
  async function save(e: React.SubmitEvent) {
    await shell.saveWithSettings(
      e,
      () => {
        const base: Record<string, string> = {};
        for (const key of MEMBER_SETTING_SAVE_KEYS) {
          base[key] = settingRowValue(rows, key);
        }
        const encoded = encodeMemberSettingsTranslatableForStorage(
          translatable.translatableMaps,
          locale.i18nEnabled,
          locale.primaryLocale,
        );

        return { ...base, ...encoded };
      },
      saveExtras,
    );
    setSaveExtras({});
    setRequestReconsent(false);
  }

  const rowValues = readMemberSettingRowValues(rows);

  return {
    ...rowValues,
    translatableMaps: translatable.translatableMaps,
    maintenanceMessage: translatable.maintenanceMessage,
    privacyHtml: translatable.privacyHtml,
    termsHtml: translatable.termsHtml,
    legalBodyChanged: translatable.legalBodyChanged,
    contentRevision,
    onChange: shell.set,
    onMaintenanceChange: translatable.handleMaintenanceChange,
    onPrivacyChange: translatable.handlePrivacyChange,
    onTermsChange: translatable.handleTermsChange,
    onRequestReconsentChange,
    requestReconsent,
    loading: shell.loading,
    loadError: shell.loadError,
    saving: shell.saving,
    saveError: shell.saveError,
    fieldErrors: shell.fieldErrors,
    save,
  };
}
