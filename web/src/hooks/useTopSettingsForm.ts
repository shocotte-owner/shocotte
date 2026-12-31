'use client';

import type { AdminFormMode } from '@/components/admin/AdminEditPreviewToggle';
import { useAdminSettingsFormShell } from '@/hooks/useAdminSettingsFormShell';
import { useTopSettingsTranslatableState } from '@/hooks/useTopSettingsTranslatableState';
import { buildTopSettingsWireMap } from '@/lib/buildTopSettingsWireMap';
import type React from 'react';
import { useState } from 'react';

/** TOP 設定フォームの load / translatable 状態 / 保存 / 編集プレビュー */
export function useTopSettingsForm() {
  const shell = useAdminSettingsFormShell({ path: '/admin/top-settings' });
  const { locale, rows, settingsLoading, contentRevision, clearErrors, set } =
    shell;
  const [mode, setMode] = useState<AdminFormMode>('edit');

  const translatable = useTopSettingsTranslatableState({
    rows,
    loading: settingsLoading,
    contentRevision,
    primaryLocale: locale.primaryLocale,
    editLocale: locale.editLocale,
    clearErrors,
  });

  /** translatable を encode して設定を保存 */
  async function save(e: React.SubmitEvent) {
    await shell.saveWithSettings(e, () =>
      buildTopSettingsWireMap(
        rows,
        translatable.translatableMaps,
        translatable.sections,
        translatable.bodyHtmlMaps,
        locale.i18nEnabled,
        locale.primaryLocale,
      ),
    );
  }

  return {
    rows,
    loading: shell.loading,
    loadError: shell.loadError,
    saving: shell.saving,
    saveError: shell.saveError,
    fieldErrors: shell.fieldErrors,
    set,
    save,
    mode,
    setMode,
    translatableMaps: translatable.translatableMaps,
    sections: translatable.sections,
    handleSectionsChange: translatable.handleSectionsChange,
    handleSectionChange: translatable.handleSectionChange,
    metaTitle: translatable.metaTitle,
    metaDescription: translatable.metaDescription,
    setMetaTitle: translatable.setMetaTitle,
    setMetaDescription: translatable.setMetaDescription,
  };
}
