/**
 * middleware の rewrite / 301 / 404 判定（テスト可能な純粋関数）
 */

import { match } from 'ts-pattern';
import { stripPublicLocalePrefix } from './publicLocalePath';
import type { PublicLocaleRoutingConfig } from './publicLocaleRoutingConfig';
import { PUBLIC_MISSING_PATH_RESOLVE_SLUG } from './publicNotFoundPageSlug';
import { resolveShocotteAdminPath } from './resolveShocotteAdminPath';

/** middleware が触らない公開固定ルート（単一セグメント） */
const RESERVED_TOP_LEVEL = new Set([
  'articles',
  'forms',
  'shop',
  'member',
  'api',
  'sanctum',
  'storage',
  'mcp',
  'oauth',
  'admin',
  'resolve',
  '_next',
]);

/** locale 除去後に実 page がある第1セグメント（infra は含めない） */
const BARE_FILE_ROOTS = new Set([
  'articles',
  'forms',
  'shop',
  'member',
  'resolve',
]);

/** `(site)/member/*` に実 page がある第2セグメント */
const KNOWN_MEMBER_SEGMENTS = new Set([
  'account',
  'forgot-password',
  'login',
  'register',
  'reset-password',
]);

/** 公開欠け URL の内部 rewrite 先 */
function publicMissingResolvePath(): string {
  return `/resolve/${PUBLIC_MISSING_PATH_RESOLVE_SLUG}`;
}

/** middleware がページへ届ける結果 */
export type MiddlewareRoutingDecision =
  | { kind: 'notFound' }
  | { kind: 'redirect'; location: string }
  | {
      kind: 'rewrite';
      rewriteTo: string;
      visitorLocale: string | null;
      barePathname: string;
    }
  | {
      kind: 'next';
      rewriteTo: null;
      visitorLocale: string | null;
      barePathname: string;
    };

/**
 * Core と同じ規則で SHOCOTTE_ADMIN_PATH を解決する
 */
export function configuredAdminPathForTest(): string {
  return resolveShocotteAdminPath(process.env.SHOCOTTE_ADMIN_PATH);
}

/**
 * pathname を内部 rewrite 先へ解決する。不要なら null
 *
 * 管理 URL は `/admin/*` へ。公開 CMS slug は `(site)/resolve/[slug]` へ。
 * `(site)/[slug]` は管理の第1セグメントと衝突するため使わない（f819f1f）。
 * 旧 `/_resolve/*` は Next の private フォルダと相性が悪く 404 になるため `resolve` を使う。
 * `member` / `articles` / `forms` / `resolve` 配下の未知 path は欠け届け先へ寄せる。
 *
 * @param pathname URL pathname
 * @param adminBase 管理画面第1セグメント
 */
export function resolveMiddlewareRewrite(
  pathname: string,
  adminBase: string,
): string | null {
  const configured = resolveShocotteAdminPath(adminBase);

  if (pathnameHasPrefix(pathname, configured)) {
    const suffix = pathname.slice(`/${configured}`.length);
    return `/admin${suffix}`;
  }

  const parts = pathname.split('/').filter((part) => part !== '');
  if (parts.length === 0) {
    return null;
  }

  const first = parts[0]!.toLowerCase();
  if (first.includes('.')) {
    return null;
  }

  if (!RESERVED_TOP_LEVEL.has(first)) {
    if (parts.length === 1) {
      return `/resolve/${first}`;
    }

    return publicMissingResolvePath();
  }

  return rewriteReservedPublicPathMiss(parts);
}

/**
 * /oauth のうち実 page がある path だけ通す
 *
 * @param parts pathname のセグメント（空要素なし）
 */
function rewriteOAuthPath(parts: string[]): string | null {
  const second = parts[1]?.toLowerCase();
  if (parts.length === 2 && second === 'authorize') {
    return null;
  }

  if (
    second === 'session-entry' &&
    (parts.length === 3 ||
      (parts.length === 4 && parts[3]!.toLowerCase() === 'consume'))
  ) {
    return null;
  }

  return publicMissingResolvePath();
}

/**
 * 予約プレフィックス配下で、実 page が無い path を欠け届け先へ寄せる
 *
 * @param parts pathname のセグメント（空要素なし）
 */
function rewriteReservedPublicPathMiss(parts: string[]): string | null {
  const first = parts[0]!.toLowerCase();

  return match(first)
    .with('member', () => {
      if (parts.length === 1) {
        return publicMissingResolvePath();
      }

      const second = parts[1]!.toLowerCase();
      if (parts.length === 2 && KNOWN_MEMBER_SEGMENTS.has(second)) {
        return null;
      }

      return publicMissingResolvePath();
    })
    .with('articles', () => {
      if (parts.length <= 2) {
        return null;
      }

      return publicMissingResolvePath();
    })
    .with('forms', () => {
      if (parts.length === 1) {
        return publicMissingResolvePath();
      }

      if (parts.length === 2) {
        return null;
      }

      return publicMissingResolvePath();
    })
    .with('shop', () => {
      if (parts.length === 1) {
        return null;
      }

      const second = parts[1]!.toLowerCase();

      return match(second)
        .with('products', () =>
          parts.length === 3 ? null : publicMissingResolvePath(),
        )
        .with('cart', () =>
          parts.length === 2 ? null : publicMissingResolvePath(),
        )
        .with('checkout', () =>
          parts.length === 2 ? null : publicMissingResolvePath(),
        )
        .with('order-complete', () => {
          if (parts.length === 2) {
            return null;
          }

          if (
            parts.length === 4 &&
            parts[2]!.toLowerCase() === 'documents' &&
            match(parts[3]!.toLowerCase())
              .with('slip', 'receipt', () => true)
              .otherwise(() => false)
          ) {
            return null;
          }

          return publicMissingResolvePath();
        })
        .with('orders', () => {
          if (parts.length === 2 || parts.length === 3) {
            return null;
          }

          if (
            parts.length === 5 &&
            parts[3]!.toLowerCase() === 'documents' &&
            match(parts[4]!.toLowerCase())
              .with('slip', 'receipt', () => true)
              .otherwise(() => false)
          ) {
            return null;
          }

          return publicMissingResolvePath();
        })
        .with('receipts', () =>
          parts.length === 3 ? null : publicMissingResolvePath(),
        )
        .with('shipping', () =>
          parts.length === 2 ? null : publicMissingResolvePath(),
        )
        .otherwise(() => publicMissingResolvePath());
    })
    .with('resolve', () => {
      if (parts.length === 2) {
        return null;
      }

      return publicMissingResolvePath();
    })
    .with('oauth', () => rewriteOAuthPath(parts))
    .otherwise(() => null);
}

/**
 * locale プレフィックス込みの公開 URL を rewrite / 301 / 404 に解決する
 *
 * @param pathname     ブラウザ pathname
 * @param adminBase    管理画面第1セグメント
 * @param localeConfig 公開多言語設定
 */
export function resolveMiddlewareDecision(
  pathname: string,
  adminBase: string,
  localeConfig: PublicLocaleRoutingConfig,
): MiddlewareRoutingDecision {
  const configured = resolveShocotteAdminPath(adminBase);
  const stripped = localeConfig.i18nEnabled
    ? stripPublicLocalePrefix(pathname, localeConfig.availableLocales)
    : { locale: null, pathname };
  const blocked = blockedRoutingDecision(
    pathname,
    stripped,
    configured,
    localeConfig,
  );
  if (blocked !== null) {
    return blocked;
  }

  return reachabilityDecision(stripped, configured, localeConfig);
}

/**
 * 到達性テスト用。rewrite しない／404／301 は null
 *
 * @param pathname     ブラウザ pathname
 * @param adminBase    管理画面第1セグメント
 * @param localeConfig 公開多言語設定
 */
export function resolveLocaleMiddlewareRewriteTo(
  pathname: string,
  adminBase: string,
  localeConfig: PublicLocaleRoutingConfig,
): string | null {
  const decision = resolveMiddlewareDecision(pathname, adminBase, localeConfig);
  return match(decision)
    .with({ kind: 'rewrite' }, (item) => item.rewriteTo)
    .with({ kind: 'next' }, () => null)
    .with({ kind: 'redirect' }, () => null)
    .with({ kind: 'notFound' }, () => null)
    .exhaustive();
}

/**
 * locale 除去結果
 */
type StrippedPublicPath = { locale: string | null; pathname: string };

/**
 * 301 / 404 になる経路だけ返す
 *
 * @param pathname     ブラウザ pathname
 * @param stripped     locale 除去結果
 * @param configured   解決済み管理第1セグメント
 * @param localeConfig 公開多言語設定
 */
function blockedRoutingDecision(
  pathname: string,
  stripped: StrippedPublicPath,
  configured: string,
  localeConfig: PublicLocaleRoutingConfig,
): MiddlewareRoutingDecision | null {
  if (
    stripped.locale !== null &&
    stripped.locale === localeConfig.primaryLocale
  ) {
    return { kind: 'redirect', location: stripped.pathname };
  }

  if (
    stripped.locale !== null &&
    isBlockedAdminPath(stripped.pathname, configured)
  ) {
    return { kind: 'notFound' };
  }

  if (
    stripped.locale === null &&
    configured !== 'admin' &&
    pathnameHasPrefix(pathname, 'admin')
  ) {
    return { kind: 'notFound' };
  }

  return null;
}

/**
 * rewrite / next の到達先を決める
 *
 * @param stripped     locale 除去結果
 * @param configured   解決済み管理第1セグメント
 * @param localeConfig 公開多言語設定
 */
function reachabilityDecision(
  stripped: StrippedPublicPath,
  configured: string,
  localeConfig: PublicLocaleRoutingConfig,
): MiddlewareRoutingDecision {
  const barePathname = stripped.pathname;
  const visitorLocale = localeConfig.i18nEnabled
    ? (stripped.locale ?? localeConfig.primaryLocale)
    : null;
  const existing = resolveMiddlewareRewrite(barePathname, configured);
  const rewriteTo =
    stripped.locale === null
      ? existing
      : rewriteAfterLocaleStrip(barePathname, existing);

  if (rewriteTo === null) {
    return {
      kind: 'next',
      rewriteTo: null,
      visitorLocale,
      barePathname,
    };
  }

  return { kind: 'rewrite', rewriteTo, visitorLocale, barePathname };
}

/**
 * 第1セグメントが prefix のパスか
 *
 * @param pathname URL pathname
 * @param prefix   先頭セグメント
 */
function pathnameHasPrefix(pathname: string, prefix: string): boolean {
  return pathname === `/${prefix}` || pathname.startsWith(`/${prefix}/`);
}

/**
 * locale 付き URL で管理パスを禁止するか
 *
 * @param barePathname locale 除去後の pathname
 * @param adminBase    設定された管理第1セグメント
 */
function isBlockedAdminPath(barePathname: string, adminBase: string): boolean {
  if (pathnameHasPrefix(barePathname, adminBase)) {
    return true;
  }

  return adminBase !== 'admin' && pathnameHasPrefix(barePathname, 'admin');
}

/**
 * locale 除去後に実 page へ届ける rewrite 先
 *
 * @param barePathname locale 除去後
 * @param existing     無印と同じ resolve 結果
 */
function rewriteAfterLocaleStrip(
  barePathname: string,
  existing: string | null,
): string | null {
  if (existing !== null) {
    return existing;
  }

  if (barePathname === '/') {
    return '/';
  }

  const first = barePathname.split('/').filter((part) => part !== '')[0];
  if (first === undefined) {
    return '/';
  }

  const segment = first.toLowerCase();
  if (BARE_FILE_ROOTS.has(segment)) {
    return barePathname;
  }

  if (RESERVED_TOP_LEVEL.has(segment)) {
    return null;
  }

  return barePathname;
}
