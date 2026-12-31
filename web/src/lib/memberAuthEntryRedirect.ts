import { optionalSafeSameSitePath } from '@/lib/memberIntendedPath';
import { stripPublicLocalePrefix } from '@/lib/publicLocalePath';
import type { PublicLocaleRoutingConfig } from '@/lib/publicLocaleRoutingConfig';

const AUTH_PATHS = new Set([
  '/member/login',
  '/member/register',
  '/member/forgot-password',
  '/member/reset-password',
]);

/** locale を除いて認証後に戻れるパスだけを返す */
export function memberReturnPath(
  raw: string | null,
  config: PublicLocaleRoutingConfig,
): string | null {
  const safe = optionalSafeSameSitePath(raw);
  if (safe === null) return null;
  const url = new URL(safe, 'https://shocotte.invalid');
  const pathname = barePath(url.pathname, config);
  return optionalSafeSameSitePath(`${pathname}${url.search}${url.hash}`);
}

/** 認証画面では明示した戻り先を優先し、それ以外の画面は現在地を返す */
export function memberReturnPathForPage(
  location: string,
  previous: string | null,
  config: PublicLocaleRoutingConfig,
): string | null {
  const url = new URL(location, 'https://shocotte.invalid');
  if (!AUTH_PATHS.has(barePath(url.pathname, config))) {
    return memberReturnPath(`${url.pathname}${url.search}${url.hash}`, config);
  }
  if (url.searchParams.has('redirect')) {
    return memberReturnPath(url.searchParams.get('redirect'), config);
  }
  return memberReturnPath(previous, config);
}

/** 共通の公開リンクから認証画面へ戻り先を引き継ぐ */
export function memberAuthLinkHref(
  href: string,
  returnPath: string | null,
  config: PublicLocaleRoutingConfig,
): string {
  if (!href.startsWith('/') || href.startsWith('//')) return href;
  const url = new URL(href, 'https://shocotte.invalid');
  if (!AUTH_PATHS.has(barePath(url.pathname, config))) return href;
  if (url.searchParams.has('redirect')) return href;
  const safe = memberReturnPath(returnPath, config);
  if (safe === null) return href;
  url.searchParams.set('redirect', safe);
  return `${url.pathname}${url.search}${url.hash}`;
}

/** 公開 locale と末尾スラッシュを除いた画面パス */
function barePath(pathname: string, config: PublicLocaleRoutingConfig): string {
  const bare = config.i18nEnabled
    ? stripPublicLocalePrefix(pathname, config.availableLocales).pathname
    : pathname;
  return bare.replace(/\/$/, '') || '/';
}
