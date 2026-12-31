'use client';

import { ADMIN_LOGIN_SETTING_KEYS } from '@/components/admin/AdminLoginSettingsSection';
import { useAdminLoginSettingsConfirm } from '@/hooks/useAdminLoginSettingsConfirm';
import { useAdminSettingsFormShell } from '@/hooks/useAdminSettingsFormShell';
import {
  filterGeneralSettingRows,
  GENERAL_SETTING_KEYS,
  pickSettingRowsForSave,
} from '@/lib/adminSettingsKeys';
import {
  buildSitePublicCopyMapsFromRows,
  encodeSitePublicCopyMapsForStorage,
  isSitePublicCopyTranslatableKey,
  projectSitePublicCopyRows,
  SITE_PUBLIC_COPY_TRANSLATABLE_KEYS,
} from '@/lib/sitePublicCopyTranslatable';
import type { TranslatableFieldMaps } from '@/lib/types';
import type React from 'react';
import { useEffect, useRef, useState } from 'react';

/** サイト情報の load / 言語別 draft / 保存 */
export function useGeneralSettingsForm() {
  const shell = useAdminSettingsFormShell();
  const loginConfirm = useAdminLoginSettingsConfirm();
  const { locale, rows, settingsLoading, contentRevision, clearErrors } = shell;
  const rowsRef = useRef(rows);
  const baselineRef = useRef(rows);

  const [translatableMaps, setTranslatableMaps] =
    useState<TranslatableFieldMaps>({});

  useEffect(() => {
    rowsRef.current = rows;
  });

  useEffect(() => {
    if (settingsLoading) {
      return;
    }

    baselineRef.current = rowsRef.current;
    setTranslatableMaps(
      buildSitePublicCopyMapsFromRows(rowsRef.current, locale.primaryLocale),
    );
  }, [settingsLoading, contentRevision, locale.primaryLocale]);

  /** 言語別文言は編集中 locale だけ更新し、それ以外は設定行を更新する */
  function set(key: string, value: string) {
    if (isSitePublicCopyTranslatableKey(key)) {
      setTranslatableMaps((prev) => ({
        ...prev,
        [key]: { ...(prev[key] ?? {}), [locale.editLocale]: value },
      }));
      clearErrors();
      return;
    }

    shell.set(key, value);
  }

  /** サイト情報だけを encode して保存する */
  async function save(e: React.SubmitEvent) {
    e.preventDefault();
    const confirmed = await loginConfirm.ensure(baselineRef.current, rows);
    if (!confirmed) {
      return;
    }
    await shell.saveWithSettings(e, () => {
      const base: Record<string, string> = {};
      for (const row of pickSettingRowsForSave(rows, GENERAL_SETTING_KEYS)) {
        base[row.key] = row.value ?? '';
      }

      const encoded = encodeSitePublicCopyMapsForStorage(
        translatableMaps,
        locale.i18nEnabled,
        locale.primaryLocale,
      );
      for (const key of SITE_PUBLIC_COPY_TRANSLATABLE_KEYS) {
        if (key in base) {
          base[key] = encoded[key] ?? '';
        }
      }
      for (const row of pickSettingRowsForSave(
        rows,
        ADMIN_LOGIN_SETTING_KEYS,
      )) {
        base[row.key] = row.value ?? '';
      }

      return base;
    });
  }

  return {
    rows: projectSitePublicCopyRows(
      filterGeneralSettingRows(rows),
      translatableMaps,
      locale.editLocale,
    ),
    translatableMaps,
    loading: shell.loading,
    loadError: shell.loadError,
    saving: shell.saving,
    saveError: shell.saveError,
    fieldErrors: shell.fieldErrors,
    set,
    save,
    loginRows: rows.filter((row) => ADMIN_LOGIN_SETTING_KEYS.has(row.key)),
    loginConfirm,
  };
}
