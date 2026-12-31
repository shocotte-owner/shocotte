'use client';

import { useAdminI18n } from '@/hooks/useAdminI18n';
import { usePaginatedList } from '@/hooks/usePaginatedList';
import { storeAdminFlash } from '@/lib/adminFlash';
import type { AdminListPerPageOption } from '@/lib/adminListPerPageCookie';
import { ApiClientError } from '@/lib/apiClientError';
import { apiMutate } from '@/lib/browserClient';
import type { PaginationLink } from '@/lib/types';
import { useState } from 'react';

/** 削除確認待ちの行 */
interface PendingDelete {
  id: number;
  label: string | null;
}

/** useAdminList のオプション */
interface UseAdminListOptions {
  path: string;
  deletePath?: string;
  pageParam?: string;
  query?: Record<string, string | undefined>;
  emptyMessage?: string;
  deleteConfirmMessage?: string;
  deleteSuccessMessage?: string;
}

/** useAdminList の戻り値 */
interface UseAdminListResult<T> {
  rows: T[];
  total: number;
  loading: boolean;
  error: string | null;
  emptyMessage: string;
  deleteConfirmMessage: string;
  links: PaginationLink[];
  followLink: (url: string | null) => void;
  reload: () => Promise<void>;
  remove: (id: number, label?: string) => void;
  confirmOpen: boolean;
  confirmBusy: boolean;
  confirmDelete: () => Promise<void>;
  cancelDelete: () => void;
  perPage: AdminListPerPageOption;
  setPerPage: (perPage: AdminListPerPageOption) => void;
  page: number;
  setPage: (page: number) => void;
  /** 編集リンク用の一覧相対 URL */
  listHref: string;
}

/** 削除確認メッセージを解決する */
function resolveDeleteConfirmMessage(
  pendingDelete: PendingDelete | null,
  fallback: string,
  t: (key: string, params?: Record<string, string | number>) => string,
): string {
  if (pendingDelete?.label) {
    return t('ui.confirm.deleteNamed', { title: pendingDelete.label });
  }

  return fallback;
}

/** 管理一覧ページ共通: ロード・エラー・削除確認・flash・ページネーション */
export function useAdminList<T extends { id: number }>({
  path,
  deletePath,
  pageParam = 'page',
  query,
  emptyMessage,
  deleteConfirmMessage,
  deleteSuccessMessage,
}: UseAdminListOptions): UseAdminListResult<T> {
  const { t } = useAdminI18n();
  const resolvedEmpty = emptyMessage ?? t('ui.common.emptyData');
  const resolvedDeleteConfirmFallback =
    deleteConfirmMessage ?? t('ui.confirm.deleteGeneric');
  const resolvedDeleteSuccess = deleteSuccessMessage ?? t('ui.flash.deleted');
  const resolvedDeletePath = deletePath ?? path;

  const {
    rows,
    total,
    loading,
    error,
    links,
    followLink,
    reload,
    perPage,
    setPerPage,
    page,
    setPage,
    listHref,
  } = usePaginatedList<T>({ path, pageParam, query });

  const [pendingDelete, setPendingDelete] = useState<PendingDelete | null>(
    null,
  );
  const [confirmBusy, setConfirmBusy] = useState(false);

  /** 削除確認ダイアログを開く */
  function remove(id: number, label?: string) {
    setPendingDelete({ id, label: label ?? null });
  }

  /** 削除確認をキャンセルする */
  function cancelDelete() {
    if (!confirmBusy) {
      setPendingDelete(null);
    }
  }

  /** 選択中の行を API 経由で削除する */
  async function confirmDelete() {
    if (pendingDelete === null) {
      return;
    }
    setConfirmBusy(true);
    try {
      await apiMutate('DELETE', `${resolvedDeletePath}/${pendingDelete.id}`);
      storeAdminFlash(resolvedDeleteSuccess);
      setPendingDelete(null);
      await reload();
    } catch (err) {
      const parsed = getApiErrorState(err, t);
      storeAdminFlash(parsed.banner, 'error');
    } finally {
      setConfirmBusy(false);
    }
  }

  return {
    rows,
    total,
    loading,
    error,
    emptyMessage: resolvedEmpty,
    deleteConfirmMessage: resolveDeleteConfirmMessage(
      pendingDelete,
      resolvedDeleteConfirmFallback,
      t,
    ),
    links,
    followLink,
    reload,
    remove,
    confirmOpen: pendingDelete !== null,
    confirmBusy,
    confirmDelete,
    cancelDelete,
    perPage,
    setPerPage,
    page,
    setPage,
    listHref,
  };
}

/**
 * API エラーをバナーとフィールドエラーに変換
 */
export function getApiErrorState(
  err: unknown,
  t?: (key: string) => string,
): {
  banner: string;
  fieldErrors: Record<string, string>;
} {
  if (err instanceof ApiClientError) {
    if (err.status === 419 && t) {
      return {
        banner: t('ui.errors.sessionExpired'),
        fieldErrors: err.fieldErrors,
      };
    }
    if (err.status === 403 && t) {
      return {
        banner: t('ui.flash.permissionDenied'),
        fieldErrors: err.fieldErrors,
      };
    }
    return { banner: err.message, fieldErrors: err.fieldErrors };
  }
  // HTML エラーページを JSON パースした SyntaxError 等は生メッセージを出さない
  if (err instanceof SyntaxError) {
    return {
      banner: t
        ? t('ui.errors.processFailed')
        : '処理に失敗しました。しばらくしてからもう一度お試しください。',
      fieldErrors: {},
    };
  }
  return {
    banner: err instanceof Error ? err.message : 'Operation failed',
    fieldErrors: {},
  };
}
