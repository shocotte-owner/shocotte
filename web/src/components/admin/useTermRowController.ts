import {
  deleteTaxonomyTerm,
  parseTaxonomyTermSaveError,
  saveTaxonomyTerm,
  taxonomyTermDeleteErrorBanner,
} from '@/components/admin/taxonomyTermRowApi';
import { useAdminI18n } from '@/hooks/useAdminI18n';
import { useContentEditLocale } from '@/hooks/useContentEditLocale';
import type { TaxonomyNameMap } from '@/lib/taxonomyTranslatable';
import { useState } from 'react';

/** ターム行の編集・削除状態 */
export function useTermRowController({
  termId,
  kind,
  initialSlug,
  initialNameMap,
  onChanged,
  onError,
}: {
  termId: number;
  kind: 'categories' | 'tags';
  initialSlug: string;
  initialNameMap: TaxonomyNameMap;
  onChanged: () => void;
  onError: (message: string) => void;
}) {
  const { t } = useAdminI18n();
  const { editLocale, fallbackLocale, i18nEnabled, primaryLocale } =
    useContentEditLocale();
  const [editing, setEditing] = useState(false);
  const [editNameMap, setEditNameMap] = useState<TaxonomyNameMap>({});
  const [slug, setSlug] = useState(initialSlug);
  const [busy, setBusy] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [pendingDelete, setPendingDelete] = useState(false);
  const [confirmBusy, setConfirmBusy] = useState(false);

  /** 編集を保存 */
  async function saveEdit() {
    setBusy(true);
    onError('');
    setFieldErrors({});
    try {
      await saveTaxonomyTerm({
        kind,
        termId,
        editNameMap,
        slug,
        i18nEnabled,
        primaryLocale,
        t,
      });
      setEditing(false);
      onChanged();
    } catch (err) {
      const parsed = parseTaxonomyTermSaveError(err, t);
      setFieldErrors(parsed.fieldErrors);
      onError(parsed.banner);
    } finally {
      setBusy(false);
    }
  }

  /** 削除確認後にタームを削除 */
  async function confirmDelete() {
    setConfirmBusy(true);
    onError('');
    try {
      await deleteTaxonomyTerm({ kind, termId, t });
      setPendingDelete(false);
      onChanged();
    } catch (err) {
      onError(taxonomyTermDeleteErrorBanner(err, t));
    } finally {
      setConfirmBusy(false);
    }
  }

  /** 編集モードを開く */
  function startEdit() {
    setEditNameMap({ ...initialNameMap });
    setSlug(initialSlug);
    setFieldErrors({});
    setEditing(true);
  }

  /** 編集モードを閉じる */
  function stopEdit() {
    setEditing(false);
    setFieldErrors({});
    onError('');
  }

  return {
    editLocale,
    fallbackLocale,
    editing,
    editNameMap,
    setEditNameMap,
    slug,
    setSlug,
    busy,
    fieldErrors,
    setFieldErrors,
    pendingDelete,
    setPendingDelete,
    confirmBusy,
    saveEdit,
    confirmDelete,
    startEdit,
    stopEdit,
  };
}
