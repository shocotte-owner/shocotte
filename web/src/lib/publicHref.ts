/**
 * 同一サイトの公開 href に訪問者 locale を付ける（保存値は無印のまま）
 */
import {
  stripPublicLocalePrefix,
  withLocalePrefix,
} from '@/lib/publicLocalePath';

/** publicHref が参照する locale 情報 */
export type PublicHrefLocale = {
  locale: string;
  primaryLocale: string;
  i18nEnabled?: boolean;
  availableLocales?: ReadonlyArray<string | { code: string }>;
};

const SKIP_PATH_PREFIXES = [
  '/storage',
  '/api',
  '/sanctum',
  '/mcp',
  '/_next',
] as const;

/**
 * 同一サイトの path か（先頭 / かつプロトコル相対ではない）
 *
 * @param href href 文字列
 */
export function isSameSitePublicPath(href: string): boolean {
  return href.startsWith('/') && !href.startsWith('//');
}

/**
 * 利用中の locale コードを集める
 *
 * @param locale publicHref 入力
 */
function availableLocaleCodes(locale: PublicHrefLocale): string[] {
  const fromList =
    locale.availableLocales?.map((item) =>
      typeof item === 'string' ? item : item.code,
    ) ?? [];

  return [locale.locale, locale.primaryLocale, ...fromList];
}

/**
 * 付与しない path か（メディア・API・管理）
 *
 * @param pathname クエリ無し path
 */
function shouldSkipPathname(pathname: string): boolean {
  const normalized =
    pathname.length > 1 && pathname.endsWith('/')
      ? pathname.slice(0, -1)
      : pathname;
  if (
    SKIP_PATH_PREFIXES.some(
      (prefix) => normalized === prefix || normalized.startsWith(`${prefix}/`),
    )
  ) {
    return true;
  }

  const first = normalized.split('/').filter(Boolean)[0]?.toLowerCase();

  return first === 'admin';
}

/**
 * href を path / query / hash に分ける
 *
 * @param href 同一サイト href
 */
function splitHref(href: string): {
  pathname: string;
  search: string;
  hash: string;
} {
  const hashIndex = href.indexOf('#');
  const withoutHash = hashIndex === -1 ? href : href.slice(0, hashIndex);
  const hash = hashIndex === -1 ? '' : href.slice(hashIndex);
  const queryIndex = withoutHash.indexOf('?');
  if (queryIndex === -1) {
    return { pathname: withoutHash, search: '', hash };
  }

  return {
    pathname: withoutHash.slice(0, queryIndex),
    search: withoutHash.slice(queryIndex),
    hash,
  };
}

/**
 * 同一サイト href の pathname だけ訪問者 locale を付ける。query（from 含む）は無印
 *
 * @param href   保存された無印 href、または既に付与済み
 * @param locale 訪問者 locale
 */
export function publicHref(href: string, locale: PublicHrefLocale): string {
  if (href.trim() === '') {
    return href;
  }

  const raw = href.trim();
  if (locale.i18nEnabled === false) {
    return raw;
  }

  if (!isSameSitePublicPath(raw)) {
    return raw;
  }

  const { pathname, search, hash } = splitHref(raw);
  if (pathname === '') {
    return raw;
  }

  if (shouldSkipPathname(pathname)) {
    return raw;
  }

  const bare = stripPublicLocalePrefix(
    pathname,
    availableLocaleCodes(locale),
  ).pathname;
  const prefixed = withLocalePrefix(bare, locale.locale, locale.primaryLocale);

  return `${prefixed}${search}${hash}`;
}
