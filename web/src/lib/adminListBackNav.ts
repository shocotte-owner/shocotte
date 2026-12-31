/**
 * 管理一覧 URL の page／from（KB-025c）
 */
import { toCanonicalAdminPathname } from '@/lib/adminPath';
import {
  detailHrefWithListBack,
  normalizeListBackFrom,
} from '@/lib/listBackNav';
import { withListQuery } from '@/lib/pagination';

/**
 * searchParams の page を 1 始まり整数にする
 *
 * @param raw page クエリ
 */
export function parseListPageParam(raw: string | null | undefined): number {
  if (raw === null || raw === undefined || raw === '') {
    return 1;
  }

  const page = Number.parseInt(raw, 10);

  return Number.isFinite(page) && page > 0 ? page : 1;
}

/**
 * 一覧画面の pathname がこの list path と一致するか（URL 同期してよいか）
 *
 * @param browserPathname usePathname()
 * @param listPath        `/admin/...` 正規形
 */
export function shouldSyncAdminListUrl(
  browserPathname: string | null,
  listPath: string,
): boolean {
  if (browserPathname === null || browserPathname === '') {
    return false;
  }

  return toCanonicalAdminPathname(browserPathname) === listPath;
}

/**
 * 編集・詳細 URL に一覧 from を付ける
 *
 * @param detailPath `/admin/.../id` 正規形（クエリ無し）
 * @param listHref   一覧相対 URL
 */
export function adminDetailHrefWithListBack(
  detailPath: string,
  listHref: string,
): string {
  return detailHrefWithListBack(detailPath, listHref);
}

/**
 * 現在の一覧クエリから from 用 href を作る
 *
 * @param listPath `/admin/...` 正規形
 * @param query    フィルタ
 * @param page     ページ
 * @param pageParam ページキー
 */
export function adminListHrefForBack(
  listPath: string,
  query: Record<string, string | undefined>,
  page: number,
  pageParam = 'page',
): string {
  return withListQuery(listPath, query, page, pageParam);
}

/**
 * 編集画面の from から戻り先を決める
 *
 * @param fromRaw  searchParams.from
 * @param fallback 正規化失敗時
 */
export function adminBackHrefFromFromParam(
  fromRaw: string | null | undefined,
  fallback: string,
): string {
  return normalizeListBackFrom(fromRaw) ?? fallback;
}
