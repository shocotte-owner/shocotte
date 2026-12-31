'use client';

import { NAV_ITEMS_KEY } from '@/components/admin/NavItemsSettingSection';
import { useAdminSettingsFormShell } from '@/hooks/useAdminSettingsFormShell';
import { settingRowValue } from '@/lib/adminSettingsKeys';
import {
  applyNavItemsChange,
  type NavItemDraft,
  parseNavItemsDraft,
  projectNavItemsForEdit,
  serializeNavItemsDraft,
} from '@/lib/navSettingsTranslatable';
import type { SiteNavItem } from '@/lib/siteNavItems';
import type React from 'react';
import { useEffect, useState } from 'react';

/** 公開ナビ設定の load / draft / 保存 */
export function useNavSettingsForm() {
  const shell = useAdminSettingsFormShell();
  const { locale, rows, settingsLoading, contentRevision, clearErrors } = shell;
  const [drafts, setDrafts] = useState<NavItemDraft[]>([]);
  const [items, setItems] = useState<SiteNavItem[]>([]);

  useEffect(() => {
    if (settingsLoading) {
      return;
    }

    setDrafts(
      parseNavItemsDraft(
        settingRowValue(rows, NAV_ITEMS_KEY),
        locale.primaryLocale,
      ),
    );
  }, [settingsLoading, contentRevision, locale.primaryLocale, rows]);

  useEffect(() => {
    setItems(projectNavItemsForEdit(drafts, locale.editLocale));
  }, [drafts, locale.editLocale]);

  /** 表示用ナビ列を更新する */
  function handleItemsChange(next: SiteNavItem[]) {
    setDrafts((prev) => applyNavItemsChange(prev, next, locale.editLocale));
    clearErrors();
  }

  /** draft を encode して設定を保存する */
  async function save(e: React.SubmitEvent) {
    await shell.saveWithSettings(e, () => {
      const navJson = serializeNavItemsDraft(
        drafts,
        locale.i18nEnabled,
        locale.primaryLocale,
      );

      return { [NAV_ITEMS_KEY]: navJson };
    });
  }

  return {
    drafts,
    items,
    handleItemsChange,
    loading: shell.loading,
    loadError: shell.loadError,
    saving: shell.saving,
    saveError: shell.saveError,
    fieldErrors: shell.fieldErrors,
    save,
  };
}
