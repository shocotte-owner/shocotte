'use client';

import { useAdminI18n } from '@/hooks/useAdminI18n';
import { getApiErrorState } from '@/hooks/useAdminList';
import { useAdminSettingsRows } from '@/hooks/useAdminSettingsRows';
import { useContentEditLocale } from '@/hooks/useContentEditLocale';
import { storeAdminFlash } from '@/lib/adminFlash';
import { apiMutate } from '@/lib/browserClient';
import React, { useState } from 'react';

/** 設定 API の Wire settings ボディ */
export type AdminSettingsWireMap = Record<string, string | null>;

/**
 * 設定フォーム（TOP / メール / フッター / ナビ等）の共有 load・エラー・保存シェル
 *
 * @param options.path 設定 API（既定 /admin/settings。TOP は /admin/top-settings）
 */
export function useAdminSettingsFormShell(options: { path?: string } = {}) {
  const path = options.path ?? '/admin/settings';
  const { t } = useAdminI18n();
  const locale = useContentEditLocale();
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  /** 保存エラーとフィールドエラーをクリア */
  function clearErrors() {
    setSaveError(null);
    setFieldErrors({});
  }

  const { rows, loading, loadError, contentRevision, load, set } =
    useAdminSettingsRows({ onMutate: clearErrors, path });

  /**
   * 設定 API を実行し flash と再 load する
   *
   * @param settings Wire形式 settings
   * @param extras settings 外の任意キー
   */
  async function persistSettings(
    settings: AdminSettingsWireMap,
    extras?: Record<string, unknown>,
  ) {
    await apiMutate('PUT', path, { settings, ...extras });
    storeAdminFlash(t('ui.flash.saved'));
    await load();
  }

  /**
   * フォーム submit ハンドラ（settings を組み立てて保存）
   *
   * @param e submit イベント
   * @param buildSettings 保存用 Wire settings
   * @param extras settings 外の任意キー（会員規約再同意等）
   */
  async function saveWithSettings(
    e: React.SubmitEvent,
    buildSettings: () => AdminSettingsWireMap,
    extras?: Record<string, unknown>,
  ) {
    e.preventDefault();
    setSaving(true);
    clearErrors();

    try {
      await persistSettings(buildSettings(), extras);
    } catch (err) {
      const parsed = getApiErrorState(err, t);
      setSaveError(parsed.banner);
      setFieldErrors(parsed.fieldErrors);
    } finally {
      setSaving(false);
    }
  }

  return {
    locale,
    rows,
    settingsLoading: loading,
    loading: loading || locale.loading,
    loadError: loadError ?? locale.loadError,
    contentRevision,
    load,
    set,
    saving,
    saveError,
    fieldErrors,
    clearErrors,
    saveWithSettings,
  };
}
