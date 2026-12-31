/**
 * 公開 URL の locale 第1セグメント（無印＝主言語、ほかは `/{locale}/…`）
 */

/**
 * 先頭セグメントが利用可能 locale なら除いた pathname を返す
 *
 * @param pathname         URL pathname
 * @param availableLocales 運用中の locale コード
 */
export function stripPublicLocalePrefix(
  pathname: string,
  availableLocales: readonly string[],
): { locale: string | null; pathname: string } {
  const trimmed = pathname.trim();
  const path = trimmed === '' ? '/' : trimmed;
  const segments = path.split('/').filter((part) => part !== '');
  if (segments.length === 0) {
    return { locale: null, pathname: '/' };
  }

  const first = segments[0]!.toLowerCase();
  const allowed = availableLocales.map((code) => code.toLowerCase());
  if (!allowed.includes(first)) {
    return { locale: null, pathname: path };
  }

  const rest = segments.slice(1);
  return {
    locale: first,
    pathname: rest.length === 0 ? '/' : `/${rest.join('/')}`,
  };
}

/**
 * 無印 pathname に訪問者 locale のプレフィックスを付ける。主言語は無印のまま
 *
 * @param pathname      無印 pathname
 * @param locale        付けたい locale
 * @param primaryLocale 主言語
 */
export function withLocalePrefix(
  pathname: string,
  locale: string,
  primaryLocale: string,
): string {
  const trimmed = pathname.trim();
  const path = trimmed === '' ? '/' : trimmed;
  const code = locale.trim().toLowerCase();
  const primary = primaryLocale.trim().toLowerCase();
  if (code === '' || code === primary) {
    return path;
  }

  return path === '/' ? `/${code}` : `/${code}${path}`;
}

/** 言語切替先 URL の入力 */
export type LocaleSwitchPathInput = {
  pathname: string;
  search?: string;
  targetLocale: string;
  primaryLocale: string;
  availableLocales: readonly string[];
};

/**
 * いまの URL を無印に戻し、切替先 locale の公開 URL にする
 *
 * @param input pathname・search・切替先・主言語・利用可能 locale
 */
export function localeSwitchPath(input: LocaleSwitchPathInput): string {
  const target = input.targetLocale.trim().toLowerCase();
  const allowed = input.availableLocales.map((code) => code.toLowerCase());
  if (target === '' || !allowed.includes(target)) {
    return appendSearch(input.pathname, input.search);
  }

  const stripped = stripPublicLocalePrefix(
    input.pathname,
    input.availableLocales,
  );
  const nextPath = withLocalePrefix(
    stripped.pathname,
    target,
    input.primaryLocale,
  );

  return appendSearch(nextPath, input.search);
}

/**
 * pathname に query を付ける
 *
 * @param pathname パス
 * @param search   `?` 付きまたは無しの query
 */
function appendSearch(pathname: string, search?: string): string {
  if (search === undefined || search === '' || search === '?') {
    return pathname;
  }

  return search.startsWith('?')
    ? `${pathname}${search}`
    : `${pathname}?${search}`;
}
