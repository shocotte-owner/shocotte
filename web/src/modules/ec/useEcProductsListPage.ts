import { usePaginatedList } from '@/hooks/usePaginatedList';
import { shouldSyncAdminListUrl } from '@/lib/adminListBackNav';
import type { EcProduct } from '@/modules/ec/types';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';

/** 商品一覧フィルタの更新値 */
export type EcProductsListFilterValues = {
  q: string;
  published: string;
  sort: string;
};

/**
 * フィルタを URL に載せる（page は触らない）
 *
 * @param pathname ブラウザ path
 * @param searchParams 現在の search
 * @param q 検索
 * @param published 公開状態
 */
function hrefWithProductFilters(
  pathname: string,
  searchParams: URLSearchParams,
  q: string,
  published: string,
  sort: string,
): string {
  const params = new URLSearchParams(searchParams.toString());
  if (q.trim() === '') {
    params.delete('q');
  } else {
    params.set('q', q.trim());
  }
  if (published === 'published' || published === 'draft') {
    params.set('published', published);
  } else {
    params.delete('published');
  }
  if (sort === 'newest' || sort === 'oldest') {
    params.set('sort', 'id');
    params.set('dir', sort === 'newest' ? 'desc' : 'asc');
  } else {
    params.delete('sort');
    params.delete('dir');
  }
  const qs = params.toString();

  return qs === '' ? pathname : `${pathname}?${qs}`;
}

/** 商品一覧のフィルタ state と API クエリ */
export function useEcProductsListPage() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [q, setQ] = useState(() => searchParams.get('q') ?? '');
  const [published, setPublished] = useState(() => {
    const raw = searchParams.get('published') ?? '';

    return raw === 'published' || raw === 'draft' ? raw : '';
  });
  const [sort, setSort] = useState(() => {
    if (searchParams.get('sort') !== 'id') {
      return 'display';
    }

    return searchParams.get('dir') === 'desc' ? 'newest' : 'oldest';
  });

  /** 検索・公開状態を更新する */
  function setFilters(next: EcProductsListFilterValues) {
    setQ(next.q);
    setPublished(
      next.published === 'published' || next.published === 'draft'
        ? next.published
        : '',
    );
    setSort(
      next.sort === 'newest' || next.sort === 'oldest' ? next.sort : 'display',
    );
  }

  useEffect(() => {
    if (
      !shouldSyncAdminListUrl(pathname, '/admin/ec/products') ||
      pathname === null
    ) {
      return;
    }

    const next = hrefWithProductFilters(
      pathname,
      searchParams,
      q,
      published,
      sort,
    );
    const current =
      searchParams.toString() === ''
        ? pathname
        : `${pathname}?${searchParams.toString()}`;
    if (next === current) {
      return;
    }

    router.replace(next, { scroll: false });
  }, [q, published, sort, pathname, router, searchParams]);

  const listQuery = useMemo(
    () => ({
      q: q.trim() || undefined,
      published:
        published === 'published' || published === 'draft'
          ? published
          : undefined,
      sort: sort === 'display' ? undefined : 'id',
      dir: sort === 'newest' ? 'desc' : sort === 'oldest' ? 'asc' : undefined,
    }),
    [q, published, sort],
  );
  const list = usePaginatedList<EcProduct>({
    path: '/admin/ec/products',
    query: listQuery,
  });

  return {
    q,
    published,
    sort,
    list,
    setFilters,
  };
}
