'use client';

import type { AdminFormMode } from '@/components/admin/AdminEditPreviewToggle';
import { useAdminI18n } from '@/hooks/useAdminI18n';
import { getApiErrorState } from '@/hooks/useAdminList';
import { useContentEditLocale } from '@/hooks/useContentEditLocale';
import type { AdminNotFoundPageWire } from '@/lib/notFoundPageSettings';
import {
  clearAdminNotFoundPage,
  fetchAdminNotFoundPage,
  flashNotFoundPageCleared,
  flashNotFoundPageSaved,
  notFoundPageBodyPlaceholder,
  notFoundPageTitlePlaceholder,
  saveAdminNotFoundPage,
} from '@/lib/notFoundPageSettingsForm';
import { wireToLocaleMap } from '@/lib/translatableContent';
import type React from 'react';
import { useCallback, useEffect, useState } from 'react';

/** 404 専用ページの読込と draft 状態 */
function useNotFoundPageDraft() {
  const { t } = useAdminI18n();
  const locale = useContentEditLocale();
  const [registered, setRegistered] = useState(false);
  const [titleMap, setTitleMap] = useState<Record<string, string>>({});
  const [bodyMap, setBodyMap] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const applyWire = useCallback(
    (wire: AdminNotFoundPageWire) => {
      setRegistered(wire.registered);
      setTitleMap(wireToLocaleMap(wire.title, locale.primaryLocale));
      setBodyMap(wireToLocaleMap(wire.body, locale.primaryLocale));
    },
    [locale.primaryLocale],
  );

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      applyWire(await fetchAdminNotFoundPage());
    } catch (err) {
      setLoadError(getApiErrorState(err, t).banner);
    } finally {
      setLoading(false);
    }
  }, [applyWire, t]);

  useEffect(() => {
    if (!locale.loading) {
      void load();
    }
  }, [locale.loading, load]);

  return {
    t,
    locale,
    registered,
    setRegistered,
    titleMap,
    setTitleMap,
    bodyMap,
    setBodyMap,
    applyWire,
    loading: loading || locale.loading,
    loadError: loadError ?? locale.loadError,
  };
}

/** 404 専用ページ設定の load / draft / 保存 / 既定に戻す */
export function useNotFoundPageSettingsForm() {
  const draft = useNotFoundPageDraft();
  const [saving, setSaving] = useState(false);
  const [clearing, setClearing] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [clearConfirmOpen, setClearConfirmOpen] = useState(false);
  const [mode, setMode] = useState<AdminFormMode>('edit');

  /** 保存エラー表示を消す */
  function clearMutationErrors() {
    setSaveError(null);
    setFieldErrors({});
  }

  /** 見出し（編集中 locale）を更新する */
  function setTitle(value: string) {
    clearMutationErrors();
    draft.setTitleMap((prev) => ({
      ...prev,
      [draft.locale.editLocale]: value,
    }));
  }

  /** 本文（編集中 locale）を更新する */
  function setBody(value: string) {
    clearMutationErrors();
    draft.setBodyMap((prev) => ({
      ...prev,
      [draft.locale.editLocale]: value,
    }));
  }

  /** 登録内容を保存する */
  async function save(e: React.SubmitEvent) {
    e.preventDefault();
    setSaving(true);
    clearMutationErrors();
    try {
      const wire = await saveAdminNotFoundPage(
        draft.titleMap,
        draft.bodyMap,
        draft.locale.i18nEnabled,
        draft.locale.primaryLocale,
      );
      if (wire) {
        draft.applyWire(wire);
      }
      flashNotFoundPageSaved(draft.t);
    } catch (err) {
      const parsed = getApiErrorState(err, draft.t);
      setSaveError(parsed.banner);
      setFieldErrors(parsed.fieldErrors);
    } finally {
      setSaving(false);
    }
  }

  /** 専用登録を削除して既定 404 に戻す */
  async function clearRegistration() {
    setClearing(true);
    clearMutationErrors();
    try {
      await clearAdminNotFoundPage();
      draft.setRegistered(false);
      draft.setTitleMap({});
      draft.setBodyMap({});
      setClearConfirmOpen(false);
      flashNotFoundPageCleared(draft.t);
    } catch (err) {
      const parsed = getApiErrorState(err, draft.t);
      setSaveError(parsed.banner);
      setFieldErrors(parsed.fieldErrors);
      setClearConfirmOpen(false);
    } finally {
      setClearing(false);
    }
  }

  return {
    registered: draft.registered,
    title: draft.titleMap[draft.locale.editLocale] ?? '',
    body: draft.bodyMap[draft.locale.editLocale] ?? '',
    setTitle,
    setBody,
    translatableMaps: {
      title: draft.titleMap,
      body: draft.bodyMap,
    },
    titlePlaceholder: notFoundPageTitlePlaceholder(
      draft.t,
      draft.locale.editLocale,
    ),
    bodyPlaceholder: notFoundPageBodyPlaceholder(
      draft.t,
      draft.locale.editLocale,
    ),
    loading: draft.loading,
    loadError: draft.loadError,
    saving,
    clearing,
    saveError,
    fieldErrors,
    save,
    clearConfirmOpen,
    setClearConfirmOpen,
    clearRegistration,
    mode,
    setMode,
  };
}
