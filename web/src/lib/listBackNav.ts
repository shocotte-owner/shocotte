/**
 * 一覧→詳細の戻り契約（KB-025）
 *
 * 詳細 URL に `?from=<一覧の相対 URL>` を付ける。
 * from は pathname + 許可クエリのみ（open redirect 防止）
 */
import { withPageQuery } from '@/lib/pagination';

/** 遷移元クエリキー */
export const LIST_BACK_FROM_QUERY = 'from';

/** pathname ごとの許可クエリ */
type ListBackRule = {
  pathPattern: RegExp;
  queryKeys: readonly string[];
};

/**
 * より具体的な path を先に置く（`/shop` が単一セグメント規則に飲まれないようにする）
 */
const LIST_BACK_RULES: readonly ListBackRule[] = [
  { pathPattern: /^\/shop$/, queryKeys: ['page', 'q'] },
  {
    pathPattern: /^\/admin\/articles$/,
    queryKeys: ['page', 'q', 'status'],
  },
  {
    pathPattern: /^\/admin\/pages$/,
    queryKeys: ['page', 'q', 'status'],
  },
  {
    pathPattern: /^\/admin\/ec\/products$/,
    queryKeys: ['page', 'q', 'published'],
  },
  {
    pathPattern: /^\/admin\/users\/(backend|customers)$/,
    queryKeys: ['page', 'q'],
  },
  {
    pathPattern: /^\/admin\/ec\/orders$/,
    queryKeys: ['page', 'q', 'status', 'guestOnly'],
  },
  {
    pathPattern: /^\/admin\/media$/,
    queryKeys: ['page', 'q'],
  },
  {
    pathPattern: /^\/[A-Za-z0-9][A-Za-z0-9_-]*$/,
    queryKeys: ['page'],
  },
];

/**
 * href を pathname / search に分ける（相対 URL のみ）
 *
 * @param href 相対 href
 */
function splitRelativeHref(href: string): {
  pathname: string;
  search: string;
} | null {
  const trimmed = href.trim();
  if (
    trimmed === '' ||
    !trimmed.startsWith('/') ||
    trimmed.startsWith('//') ||
    trimmed.includes('://') ||
    trimmed.includes('\\') ||
    trimmed.includes('..')
  ) {
    return null;
  }

  const hashIndex = trimmed.indexOf('#');
  const withoutHash = hashIndex === -1 ? trimmed : trimmed.slice(0, hashIndex);
  const queryIndex = withoutHash.indexOf('?');
  if (queryIndex === -1) {
    return { pathname: withoutHash, search: '' };
  }

  return {
    pathname: withoutHash.slice(0, queryIndex),
    search: withoutHash.slice(queryIndex + 1),
  };
}

/**
 * pathname に合うルールを返す
 *
 * @param pathname path
 */
function matchListBackRule(pathname: string): ListBackRule | null {
  for (const rule of LIST_BACK_RULES) {
    if (rule.pathPattern.test(pathname)) {
      return rule;
    }
  }

  return null;
}

/**
 * 許可キーだけ残し、空は落とす。page=1 は付けない
 *
 * @param search クエリ文字列（? なし）
 * @param allowedKeys 許可キー
 */
function filterAllowedQuery(
  search: string,
  allowedKeys: readonly string[],
): string {
  if (search === '') {
    return '';
  }

  const allowed = new Set(allowedKeys);
  const source = new URLSearchParams(search);
  const filtered = new URLSearchParams();

  for (const key of allowed) {
    const value = source.get(key);
    if (value === null || value === '') {
      continue;
    }

    if (key === 'page' && value === '1') {
      continue;
    }

    filtered.set(key, value);
  }

  return filtered.toString();
}

/**
 * from クエリ値を正規化する。不正なら null
 *
 * @param raw searchParams.from
 */
export function normalizeListBackFrom(
  raw: string | null | undefined,
): string | null {
  if (raw === null || raw === undefined) {
    return null;
  }

  const split = splitRelativeHref(raw);
  if (split === null) {
    return null;
  }

  const rule = matchListBackRule(split.pathname);
  if (rule === null) {
    return null;
  }

  const qs = filterAllowedQuery(split.search, rule.queryKeys);

  return qs === '' ? split.pathname : `${split.pathname}?${qs}`;
}

/**
 * 正規化済み from から pathname だけ取る
 *
 * @param listHref 正規化済み一覧 href
 */
export function listBackPathname(listHref: string): string {
  const queryIndex = listHref.indexOf('?');

  return queryIndex === -1 ? listHref : listHref.slice(0, queryIndex);
}

/**
 * 詳細 URL に一覧戻り from を付ける
 *
 * @param detailPath 詳細 path（クエリ無し）
 * @param listHref   一覧の相対 URL（path または path?query）
 */
export function detailHrefWithListBack(
  detailPath: string,
  listHref: string,
): string {
  const normalized = normalizeListBackFrom(listHref);
  if (normalized === null) {
    return detailPath;
  }

  const params = new URLSearchParams();
  params.set(LIST_BACK_FROM_QUERY, normalized);

  return `${detailPath}?${params.toString()}`;
}

/**
 * 一覧 path に現在ページを付けた戻り用 href
 *
 * @param listPath    一覧 path（既存クエリ可）
 * @param currentPage 1 始まり
 */
export function listHrefForBack(listPath: string, currentPage: number): string {
  return withPageQuery(listPath, currentPage);
}
