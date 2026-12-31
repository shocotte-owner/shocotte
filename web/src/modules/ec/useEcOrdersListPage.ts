import { usePaginatedList } from '@/hooks/usePaginatedList';
import type { AdminListSortProps } from '@/lib/listSort';
import type { EcOrderSummary } from '@/modules/ec/types';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useMemo } from 'react';

/** 注文一覧フィルタの更新値 */
export type EcOrdersListFilterValues = {
  q: string;
  status: string;
  guestOnly: boolean;
};

/** 検索語（q 優先。旧 ?userId= も検索欄へ載せる） */
function searchQFromParams(searchParams: URLSearchParams): string {
  const q = searchParams.get('q');
  if (q !== null && q.trim() !== '') {
    return q;
  }
  const userId = searchParams.get('userId');
  if (userId !== null && userId.trim() !== '') {
    return userId.trim();
  }

  return '';
}

/**
 * 注文一覧 URL のフィルタと日時並びを書く
 *
 * @param pathname ブラウザ path
 * @param next 上書きする値
 */
function hrefWithOrderListQuery(
  pathname: string,
  next: {
    q: string;
    status: string;
    guestOnly: boolean;
    newest: boolean;
  },
): string {
  const params = new URLSearchParams();
  if (next.q.trim() !== '') {
    params.set('q', next.q.trim());
  }
  if (next.status !== '') {
    params.set('status', next.status);
  }
  if (next.guestOnly) {
    params.set('guestOnly', '1');
  }
  if (!next.newest) {
    params.set('sort', 'createdAt');
    params.set('dir', 'asc');
  }
  const qs = params.toString();

  return qs === '' ? pathname : `${pathname}?${qs}`;
}

/** 注文一覧のフィルタ状態と API クエリ（URL が正） */
export function useEcOrdersListPage() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const q = searchQFromParams(searchParams);
  const status = searchParams.get('status') ?? '';
  const guestOnly = searchParams.get('guestOnly') === '1';
  const oldest =
    (searchParams.get('sort') === 'createdAt' ||
      searchParams.get('sort') === 'id') &&
    searchParams.get('dir') === 'asc';

  /** 検索・ゲストのみを URL に反映する */
  const setFilters = useCallback(
    (next: EcOrdersListFilterValues) => {
      router.replace(
        hrefWithOrderListQuery(pathname, {
          ...next,
          newest: !oldest,
        }),
        { scroll: false },
      );
    },
    [oldest, pathname, router],
  );

  /** 新しい順／古い順を URL に書く */
  function onSortChange({ dir: nextDir }: { dir: 'asc' | 'desc' }) {
    router.replace(
      hrefWithOrderListQuery(pathname, {
        q,
        status,
        guestOnly,
        newest: nextDir === 'desc',
      }),
      { scroll: false },
    );
  }

  const sortProps: AdminListSortProps = {
    sort: 'createdAt',
    dir: oldest ? 'asc' : 'desc',
    onSort: onSortChange,
  };

  const listQuery = useMemo(
    () => ({
      q: q.trim() || undefined,
      status: status || undefined,
      guestOnly: guestOnly ? '1' : undefined,
      sort: 'createdAt',
      dir: oldest ? 'asc' : 'desc',
    }),
    [guestOnly, oldest, q, status],
  );
  const list = usePaginatedList<EcOrderSummary>({
    path: '/admin/ec/orders',
    query: listQuery,
  });

  return {
    q,
    status,
    guestOnly,
    list,
    setFilters,
    sort: sortProps,
  };
}
