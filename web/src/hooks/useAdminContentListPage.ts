'use client';

import { useAdminI18n } from '@/hooks/useAdminI18n';
import { useAdminList } from '@/hooks/useAdminList';
import type { AdminTranslateFn } from '@/lib/adminI18nHelpers';
import { shouldSyncAdminListUrl } from '@/lib/adminListBackNav';
import type { AdminListSortProps } from '@/lib/listSort';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';

/** 記事・固定ページ一覧のメッセージ解決 */
interface AdminContentListMessages {
  emptyMessage: string;
  deleteSuccessMessage: string;
  deleteConfirmMessage?: string;
}

/** useAdminContentListPage のオプション */
interface UseAdminContentListPageOptions {
  path: string;
  resolveMessages: (t: AdminTranslateFn) => AdminContentListMessages;
  initialSort?: { sort: string; dir: 'asc' | 'desc' };
}

/**
 * フィルタを URL に載せる（page は触らない）
 *
 * @param pathname ブラウザ path
 * @param searchParams 現在の search
 * @param q 検索
 * @param status 状態
 */
function hrefWithContentFilters(
  pathname: string,
  searchParams: URLSearchParams,
  q: string,
  status: string,
): string {
  const params = new URLSearchParams(searchParams.toString());
  if (q === '') {
    params.delete('q');
  } else {
    params.set('q', q);
  }
  if (status === '') {
    params.delete('status');
  } else {
    params.set('status', status);
  }
  const qs = params.toString();

  return qs === '' ? pathname : `${pathname}?${qs}`;
}

/** 記事・固定ページ一覧: 絞込・ソート state + useAdminList */
export function useAdminContentListPage<T extends { id: number }>({
  path,
  resolveMessages,
  initialSort,
}: UseAdminContentListPageOptions) {
  const { t } = useAdminI18n();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [filterQ, setFilterQ] = useState(() => searchParams.get('q') ?? '');
  const [filterStatus, setFilterStatus] = useState(
    () => searchParams.get('status') ?? '',
  );
  const [sort, setSort] = useState(() => initialSort?.sort ?? '');
  const [dir, setDir] = useState(() => initialSort?.dir ?? '');

  const listQuery = useMemo(
    () => ({
      q: filterQ || undefined,
      status: filterStatus || undefined,
      sort: sort || undefined,
      dir: dir || undefined,
    }),
    [filterQ, filterStatus, sort, dir],
  );

  const messages = resolveMessages(t);

  const list = useAdminList<T>({
    path,
    query: listQuery,
    emptyMessage: messages.emptyMessage,
    deleteSuccessMessage: messages.deleteSuccessMessage,
    deleteConfirmMessage: messages.deleteConfirmMessage,
  });

  useEffect(() => {
    if (!shouldSyncAdminListUrl(pathname, path) || pathname === null) {
      return;
    }

    const next = hrefWithContentFilters(
      pathname,
      searchParams,
      filterQ,
      filterStatus,
    );
    const current =
      searchParams.toString() === ''
        ? pathname
        : `${pathname}?${searchParams.toString()}`;
    if (next === current) {
      return;
    }

    router.replace(next, { scroll: false });
  }, [filterQ, filterStatus, path, pathname, router, searchParams]);

  /** 絞込 q / status の変更 */
  function onFilterChange({ q, status }: { q: string; status: string }) {
    setFilterQ(q);
    setFilterStatus(status);
  }

  /** 列ヘッダーソートの変更 */
  function onSortChange({
    sort: nextSort,
    dir: nextDir,
  }: {
    sort: string;
    dir: 'asc' | 'desc';
  }) {
    setSort(nextSort);
    setDir(nextSort === '' ? '' : nextDir);
  }

  const filters = {
    q: filterQ,
    status: filterStatus,
    onChange: onFilterChange,
  };

  const sortProps: AdminListSortProps = {
    sort,
    dir,
    onSort: onSortChange,
  };

  return { t, list, filters, sort: sortProps };
}
