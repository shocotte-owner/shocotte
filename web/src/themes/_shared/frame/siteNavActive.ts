import { stripPublicLocalePrefix } from '@/lib/publicLocalePath';

/** パス末尾スラッシュを正規化する */
function normalizePath(path: string): string {
  if (path.length > 1 && path.endsWith('/')) {
    return path.slice(0, -1);
  }

  return path || '/';
}

/**
 * locale プレフィックスを除いて比較用 path にする
 *
 * @param path             pathname または href
 * @param availableLocales 運用中の locale コード
 */
function pathForNavCompare(
  path: string,
  availableLocales: readonly string[],
): string {
  const withoutQuery = path.split('?')[0] ?? path;
  if (availableLocales.length === 0) {
    return normalizePath(withoutQuery);
  }

  return normalizePath(
    stripPublicLocalePrefix(withoutQuery, availableLocales).pathname,
  );
}

/**
 * 公開ナビの href が現在ページと一致するか
 *
 * - `/` はトップのみ
 * - `/articles` は記事一覧と記事詳細
 * - その他はパス完全一致
 * - pathname / href の locale プレフィックスは比較前に除く
 */
export function isNavHrefActive(
  pathname: string,
  href: string,
  availableLocales: readonly string[] = [],
): boolean {
  const path = pathForNavCompare(pathname, availableLocales);
  const target = pathForNavCompare(href, availableLocales);

  if (target === '/') {
    return path === '/';
  }

  if (target === '/articles') {
    return path === '/articles' || path.startsWith('/articles/');
  }

  return path === target;
}

/** dropdown の子のいずれかが現在ページか */
export function isNavDropdownActive(
  pathname: string,
  children: { href: string }[],
  availableLocales: readonly string[] = [],
): boolean {
  return children.some((child) =>
    isNavHrefActive(pathname, child.href, availableLocales),
  );
}

/** ベース class に active class を付与する */
export function resolveNavLinkClass(
  baseClassName: string | undefined,
  activeClassName: string | undefined,
  isActive: boolean,
): string | undefined {
  if (!baseClassName) {
    return undefined;
  }

  return [baseClassName, isActive ? activeClassName : undefined]
    .filter(Boolean)
    .join(' ');
}

/**
 * 横並びナビのリンクが折り返してヘッダの高さを壊さないようにする
 *
 * 部品 HTML は 1 件テンプレ。件数は管理画面のナビ項目。縮めて折り返すのは禁止
 */
export function withHorizontalNavLinkClass(
  className: string | undefined,
): string {
  const parts = (className ?? '').split(/\s+/).filter(Boolean);
  if (!parts.includes('shrink-0')) {
    parts.push('shrink-0');
  }

  if (!parts.includes('whitespace-nowrap')) {
    parts.push('whitespace-nowrap');
  }

  return parts.join(' ');
}
