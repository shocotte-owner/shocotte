'use client';

import {
  SITE_FOOTER_COPYRIGHT_HTML_KEY,
  SITE_FOOTER_DESCRIPTION_HTML_KEY,
  SITE_FOOTER_LINK_COLUMNS_KEY,
} from '@/components/admin/SiteFooterSettingKeys';
import { useAdminSettingsFormShell } from '@/hooks/useAdminSettingsFormShell';
import { useFooterSettingsTranslatableState } from '@/hooks/useFooterSettingsTranslatableState';
import {
  encodeFooterHtmlSettingValue,
  serializeFooterLinkColumnsDraft,
} from '@/lib/footerSettingsTranslatable';
import type React from 'react';

/** 公開フッター設定の load / draft / 保存 */
export function useFooterSettingsForm() {
  const shell = useAdminSettingsFormShell();
  const { locale, rows, settingsLoading, contentRevision, clearErrors } = shell;

  const translatable = useFooterSettingsTranslatableState({
    rows,
    loading: settingsLoading,
    contentRevision,
    primaryLocale: locale.primaryLocale,
    editLocale: locale.editLocale,
    clearErrors,
  });

  /** draft を encode して設定を保存する */
  async function save(e: React.SubmitEvent) {
    await shell.saveWithSettings(e, () => ({
      [SITE_FOOTER_DESCRIPTION_HTML_KEY]: encodeFooterHtmlSettingValue(
        translatable.descriptionMap,
        locale.i18nEnabled,
        locale.primaryLocale,
      ),
      [SITE_FOOTER_COPYRIGHT_HTML_KEY]: encodeFooterHtmlSettingValue(
        translatable.copyrightMap,
        locale.i18nEnabled,
        locale.primaryLocale,
      ),
      [SITE_FOOTER_LINK_COLUMNS_KEY]: serializeFooterLinkColumnsDraft(
        translatable.columnDrafts,
        locale.i18nEnabled,
        locale.primaryLocale,
      ),
    }));
  }

  return {
    descriptionMap: translatable.descriptionMap,
    copyrightMap: translatable.copyrightMap,
    columnDrafts: translatable.columnDrafts,
    descriptionHtml: translatable.descriptionHtml,
    copyrightHtml: translatable.copyrightHtml,
    columns: translatable.columns,
    handleDescriptionChange: translatable.handleDescriptionChange,
    handleCopyrightChange: translatable.handleCopyrightChange,
    handleColumnsChange: translatable.handleColumnsChange,
    loading: shell.loading,
    loadError: shell.loadError,
    saving: shell.saving,
    saveError: shell.saveError,
    fieldErrors: shell.fieldErrors,
    save,
  };
}
