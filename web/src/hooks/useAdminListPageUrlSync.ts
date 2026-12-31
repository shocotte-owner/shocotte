'use client';

import {
  parseListPageParam,
  shouldSyncAdminListUrl,
} from '@/lib/adminListBackNav';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { type Dispatch, type SetStateAction, useEffect, useRef } from 'react';

/**
 * ブラウザ URL の page だけ差し替える（他クエリは維持）
 *
 * @param pathname ブラウザ pathname
 * @param searchParams 現在の search
 * @param page ページ
 * @param pageParam キー
 */
function hrefWithPageOnly(
  pathname: string,
  searchParams: URLSearchParams,
  page: number,
  pageParam: string,
): string {
  const params = new URLSearchParams(searchParams.toString());
  if (page <= 1) {
    params.delete(pageParam);
  } else {
    params.set(pageParam, String(page));
  }
  const qs = params.toString();

  return qs === '' ? pathname : `${pathname}?${qs}`;
}

/** useAdminListPageUrlSync のオプション */
interface UseAdminListPageUrlSyncOptions {
  listPath: string;
  page: number;
  setPage: Dispatch<SetStateAction<number>>;
  pageParam: string;
  /** 絞込クエリだけ（perPage を含めない） */
  filterKey: string;
  perPage: number;
  perPageReady: boolean;
  /** false のとき URL 同期しない（fixedPerPage 等） */
  enabled: boolean;
}

/**
 * 絞込または表示件数の変更で page を 1 に戻し、必要なら URL も直す
 *
 * @param shouldReset 今回リセットするか
 * @param syncUrl URL 同期するか
 * @param pathname ブラウザ path
 * @param searchParams 現在の search
 * @param pageParam ページキー
 * @param setPage page setter
 * @param skipNextUrlWrite 直後の URL 書き込みを抑止する ref
 * @param router Next router
 */
function resetListPageToFirst(
  shouldReset: boolean,
  syncUrl: boolean,
  pathname: string | null,
  searchParams: URLSearchParams,
  pageParam: string,
  setPage: Dispatch<SetStateAction<number>>,
  skipNextUrlWrite: { current: boolean },
  router: ReturnType<typeof useRouter>,
): void {
  if (!shouldReset) {
    return;
  }

  setPage(1);
  if (syncUrl && pathname !== null) {
    skipNextUrlWrite.current = true;
    router.replace(hrefWithPageOnly(pathname, searchParams, 1, pageParam), {
      scroll: false,
    });
  }
}

/**
 * 管理一覧の page state と URL を双方向同期する
 *
 * - URL→state は searchParams 変更時のみ（ローカル page 変更の直後に古い URL で戻さない）
 * - 絞込変更では page を 1 に戻す
 * - 表示件数の cookie 初回 hydrate では page を戻さない（詳細から ?page=2 で戻ったとき用）
 * - 運用者が表示件数を変えたときだけ page を 1 に戻す
 */
export function useAdminListPageUrlSync({
  listPath,
  page,
  setPage,
  pageParam,
  filterKey,
  perPage,
  perPageReady,
  enabled,
}: UseAdminListPageUrlSyncOptions): boolean {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const syncUrl = enabled && shouldSyncAdminListUrl(pathname, listPath);
  const skipNextUrlWrite = useRef(false);
  const prevFilterKey = useRef(filterKey);
  const prevPerPage = useRef(perPage);
  const perPageReadySeen = useRef(false);

  useEffect(() => {
    if (prevFilterKey.current === filterKey) {
      return;
    }

    prevFilterKey.current = filterKey;
    resetListPageToFirst(
      true,
      syncUrl,
      pathname,
      searchParams,
      pageParam,
      setPage,
      skipNextUrlWrite,
      router,
    );
  }, [filterKey, syncUrl, pathname, router, searchParams, pageParam, setPage]);

  useEffect(() => {
    if (!perPageReady) {
      return;
    }

    if (!perPageReadySeen.current) {
      perPageReadySeen.current = true;
      prevPerPage.current = perPage;
      return;
    }

    if (prevPerPage.current === perPage) {
      return;
    }

    prevPerPage.current = perPage;
    resetListPageToFirst(
      true,
      syncUrl,
      pathname,
      searchParams,
      pageParam,
      setPage,
      skipNextUrlWrite,
      router,
    );
  }, [
    perPage,
    perPageReady,
    syncUrl,
    pathname,
    router,
    searchParams,
    pageParam,
    setPage,
  ]);

  useEffect(() => {
    if (!syncUrl) {
      return;
    }

    const urlPage = parseListPageParam(searchParams.get(pageParam));
    setPage((current) => (urlPage === current ? current : urlPage));
  }, [syncUrl, searchParams, pageParam, setPage]);

  useEffect(() => {
    if (!syncUrl || pathname === null) {
      return;
    }

    if (skipNextUrlWrite.current) {
      skipNextUrlWrite.current = false;
      return;
    }

    const urlPage = parseListPageParam(searchParams.get(pageParam));
    if (urlPage === page) {
      return;
    }

    router.replace(hrefWithPageOnly(pathname, searchParams, page, pageParam), {
      scroll: false,
    });
  }, [syncUrl, page, pageParam, pathname, router, searchParams]);

  return syncUrl;
}

/** URL 同期ありのときの初期 page */
export function initialListPageFromUrl(
  enabled: boolean,
  pathname: string | null,
  listPath: string,
  pageParamValue: string | null,
): number {
  if (!enabled || !shouldSyncAdminListUrl(pathname, listPath)) {
    return 1;
  }

  return parseListPageParam(pageParamValue);
}
