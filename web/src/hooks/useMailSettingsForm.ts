'use client';

import { MAIL_ACCENT_COLOR_KEY } from '@/components/admin/mailSettingKeys';
import { useAdminSettingsFormShell } from '@/hooks/useAdminSettingsFormShell';
import { useMailSettingsTranslatableState } from '@/hooks/useMailSettingsTranslatableState';
import { settingRowValue } from '@/lib/adminSettingsKeys';
import { encodeMailTextMapsForStorage } from '@/lib/mailSettingsTranslatable';
import type React from 'react';

/** トランザクションメール設定の load / draft / 保存 */
export function useMailSettingsForm() {
  const shell = useAdminSettingsFormShell();
  const { locale, rows, settingsLoading, contentRevision, clearErrors } = shell;

  const translatable = useMailSettingsTranslatableState({
    rows,
    loading: settingsLoading,
    contentRevision,
    primaryLocale: locale.primaryLocale,
    editLocale: locale.editLocale,
    clearErrors,
  });

  /** translatable を encode して設定を保存する */
  async function save(e: React.SubmitEvent) {
    await shell.saveWithSettings(e, () => ({
      ...encodeMailTextMapsForStorage(
        translatable.fieldMaps,
        locale.i18nEnabled,
        locale.primaryLocale,
      ),
      [MAIL_ACCENT_COLOR_KEY]: settingRowValue(
        rows,
        MAIL_ACCENT_COLOR_KEY,
        '#0f766e',
      ),
    }));
  }

  /** 文面列とアクセント色の変更を振り分ける */
  function onChange(key: string, value: string) {
    if (key === MAIL_ACCENT_COLOR_KEY) {
      shell.set(key, value);
    } else {
      translatable.handleFieldChange(key, value);
    }
  }

  return {
    fields: translatable.fields,
    previewLocale: locale.editLocale,
    loading: shell.loading,
    loadError: shell.loadError,
    saving: shell.saving,
    saveError: shell.saveError,
    fieldErrors: shell.fieldErrors,
    onChange,
    save,
    fieldMaps: translatable.fieldMaps,
  };
}
