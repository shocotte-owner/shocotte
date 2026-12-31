'use client';

import { useAdminI18n } from '@/hooks/useAdminI18n';
import { getApiErrorState } from '@/hooks/useAdminList';
import { useAdminSettingsRows } from '@/hooks/useAdminSettingsRows';
import { storeAdminFlash } from '@/lib/adminFlash';
import { pickSettingRowsForSave } from '@/lib/adminSettingsKeys';
import { apiMutate } from '@/lib/browserClient';
import { useState } from 'react';

/** useAdminSettings のオプション */
export type UseAdminSettingsOptions = {
  /**
   * 保存時に送る一覧の key（未指定は全行）。
   * テーマ等の部分画面はここだけ送り、他セクションの検証を巻き込まない
   */
  saveKeys?: ReadonlySet<string>;
};

/** 管理画面サイト設定の load / set / save */
export function useAdminSettings(options: UseAdminSettingsOptions = {}) {
  const { t } = useAdminI18n();
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [saveExtras, setSaveExtras] = useState<Record<string, unknown>>({});

  /** set 時に保存エラー表示をクリア */
  function clearMutationErrors() {
    setSaveError(null);
    setFieldErrors({});
  }

  const { rows, loading, loadError, contentRevision, load, set } =
    useAdminSettingsRows({ onMutate: clearMutationErrors });

  /** 設定を一括保存（extras は settings 外の任意キー） */
  async function save(e: React.SubmitEvent) {
    e.preventDefault();
    setSaving(true);
    setSaveError(null);
    setFieldErrors({});
    try {
      const rowsToSave =
        options.saveKeys === undefined
          ? rows
          : pickSettingRowsForSave(rows, options.saveKeys);
      const settings = Object.fromEntries(
        rowsToSave.map((r) => [r.key, r.value]),
      );
      await apiMutate('PUT', '/admin/settings', {
        settings,
        ...saveExtras,
      });
      storeAdminFlash(t('ui.flash.saved'));
      setSaveExtras({});
      await load();
    } catch (err) {
      const parsed = getApiErrorState(err, t);
      setSaveError(parsed.banner);
      setFieldErrors(parsed.fieldErrors);
    } finally {
      setSaving(false);
    }
  }

  return {
    rows,
    loading,
    loadError,
    saving,
    saveError,
    fieldErrors,
    set,
    save,
    setSaveExtras,
    contentRevision,
    reload: load,
  };
}
