'use client';

import { useAdminI18n } from '@/hooks/useAdminI18n';
import { getApiErrorState } from '@/hooks/useAdminList';
import { apiGet } from '@/lib/browserClient';
import { withListQuery } from '@/lib/pagination';
import type { Paginated, PaginationLink } from '@/lib/types';
import { useCallback, useEffect, useRef, useState } from 'react';

/** 範囲外ページなら最終ページへ戻す番号（不要なら null） */
function clampPageIfOutOfRange(
  page: number,
  total: number,
  lastPage: number,
  rowCount: number,
): number | null {
  if (rowCount > 0 || total <= 0 || page <= lastPage) {
    return null;
  }

  return Math.max(1, lastPage);
}

/** 成功レスポンスを state へ反映する */
function applyPaginatedSuccess<T>(
  res: Paginated<T>,
  page: number,
  setters: {
    setRows: (rows: T[]) => void;
    setTotal: (total: number) => void;
    setLinks: (links: PaginationLink[]) => void;
    setPage: (page: number) => void;
  },
): void {
  setters.setRows(res.data);
  setters.setTotal(res.total ?? 0);
  setters.setLinks(res.links ?? []);
  const clamped = clampPageIfOutOfRange(
    page,
    res.total ?? 0,
    res.lastPage ?? 1,
    res.data.length,
  );
  if (clamped !== null) {
    setters.setPage(clamped);
  }
}

/** usePaginatedListFetch のオプション */
interface UsePaginatedListFetchOptions {
  path: string;
  page: number;
  setPage: (page: number) => void;
  pageParam: string;
  requestKey: string;
  perPageReady: boolean;
}

/** usePaginatedListFetch の戻り値 */
interface UsePaginatedListFetchResult<T> {
  rows: T[];
  total: number;
  loading: boolean;
  error: string | null;
  links: PaginationLink[];
  reload: () => Promise<void>;
  updateRow: (id: number, patch: Partial<T>) => void;
}

/** ページネーション一覧の取得・行更新 */
export function usePaginatedListFetch<T>({
  path,
  page,
  setPage,
  pageParam,
  requestKey,
  perPageReady,
}: UsePaginatedListFetchOptions): UsePaginatedListFetchResult<T> {
  const { t } = useAdminI18n();
  const [rows, setRows] = useState<T[]>([]);
  const [total, setTotal] = useState(0);
  const [links, setLinks] = useState<PaginationLink[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const fetchGeneration = useRef(0);

  const reload = useCallback(async () => {
    if (!perPageReady) {
      return;
    }

    const currentQuery = JSON.parse(requestKey) as Record<
      string,
      string | undefined
    >;
    const generation = ++fetchGeneration.current;
    setLoading(true);
    setError(null);
    try {
      const res = await apiGet<Paginated<T>>(
        withListQuery(path, currentQuery, page, pageParam),
      );
      if (generation !== fetchGeneration.current) {
        return;
      }
      applyPaginatedSuccess(res, page, {
        setRows,
        setTotal,
        setLinks,
        setPage,
      });
    } catch (err) {
      if (generation !== fetchGeneration.current) {
        return;
      }
      setError(getApiErrorState(err, t).banner);
    } finally {
      if (generation === fetchGeneration.current) {
        setLoading(false);
      }
    }
  }, [path, requestKey, page, pageParam, perPageReady, setPage, t]);

  useEffect(() => {
    if (!perPageReady) {
      setLoading(true);
      return;
    }

    void reload();
  }, [reload, perPageReady]);

  /** 一覧の 1 行を部分更新する */
  function updateRow(id: number, patch: Partial<T>) {
    setRows((prev) =>
      prev.map((row) => {
        const candidate = row as T & { id: number };

        return candidate.id === id ? { ...row, ...patch } : row;
      }),
    );
  }

  return {
    rows,
    total,
    loading,
    error,
    links,
    reload,
    updateRow,
  };
}
