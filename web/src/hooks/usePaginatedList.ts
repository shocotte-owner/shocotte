'use client';

import {
  initialListPageFromUrl,
  useAdminListPageUrlSync,
} from '@/hooks/useAdminListPageUrlSync';
import { useAdminListPerPage } from '@/hooks/useAdminListPerPage';
import { usePaginatedListFetch } from '@/hooks/usePaginatedListFetch';
import { adminListHrefForBack } from '@/lib/adminListBackNav';
import {
  adminListPerPageScopeFromPath,
  type AdminListPerPageOption,
} from '@/lib/adminListPerPageCookie';
import { pageFromPaginationUrl } from '@/lib/pagination';
import type { PaginationLink } from '@/lib/types';
import { usePathname, useSearchParams } from 'next/navigation';
import { useMemo, useState } from 'react';

/** usePaginatedList のオプション */
interface UsePaginatedListOptions {
  path: string;
  pageParam?: string;
  query?: Record<string, string | undefined>;
  /** 指定時は cookie を使わず固定件数で取得（ピッカー等）。URL 同期もしない */
  fixedPerPage?: AdminListPerPageOption;
}

/** usePaginatedList の戻り値 */
interface UsePaginatedListResult<T> {
  rows: T[];
  total: number;
  loading: boolean;
  error: string | null;
  links: PaginationLink[];
  followLink: (url: string | null) => void;
  reload: () => Promise<void>;
  updateRow: (id: number, patch: Partial<T>) => void;
  perPage: AdminListPerPageOption;
  setPerPage: (perPage: AdminListPerPageOption) => void;
  perPageReady: boolean;
  page: number;
  setPage: (page: number) => void;
  /** 編集リンク用の一覧相対 URL（`/admin/...` + 許可クエリ） */
  listHref: string;
}

/** ページネーション付き GET 一覧 */
export function usePaginatedList<T>({
  path,
  pageParam = 'page',
  query = {},
  fixedPerPage,
}: UsePaginatedListOptions): UsePaginatedListResult<T> {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const perPageScope = adminListPerPageScopeFromPath(path);
  const cookiePerPage = useAdminListPerPage(perPageScope);
  const perPage = fixedPerPage ?? cookiePerPage.perPage;
  const perPageReady = fixedPerPage !== undefined ? true : cookiePerPage.ready;
  const setPerPage = cookiePerPage.setPerPage;
  const urlSyncEnabled = fixedPerPage === undefined;

  const [page, setPage] = useState(() =>
    initialListPageFromUrl(
      urlSyncEnabled,
      pathname,
      path,
      searchParams.get(pageParam),
    ),
  );

  const filterKey = JSON.stringify(query);
  const requestKey = JSON.stringify({
    ...query,
    perPage: String(perPage),
  });

  useAdminListPageUrlSync({
    listPath: path,
    page,
    setPage,
    pageParam,
    filterKey,
    perPage,
    perPageReady,
    enabled: urlSyncEnabled,
  });

  const listHref = useMemo(
    () => adminListHrefForBack(path, query, page, pageParam),
    [path, query, page, pageParam],
  );

  const fetchState = usePaginatedListFetch<T>({
    path,
    page,
    setPage,
    pageParam,
    requestKey,
    perPageReady,
  });

  /** Laravel links の URL からページを切り替える */
  function followLink(url: string | null) {
    const nextPage = pageFromPaginationUrl(url, pageParam);

    if (nextPage !== null) {
      setPage(nextPage);
    }
  }

  return {
    rows: fetchState.rows,
    total: fetchState.total,
    loading: fetchState.loading,
    error: fetchState.error,
    links: fetchState.links,
    followLink,
    reload: fetchState.reload,
    updateRow: fetchState.updateRow,
    perPage,
    setPerPage,
    perPageReady,
    page,
    setPage,
    listHref,
  };
}
