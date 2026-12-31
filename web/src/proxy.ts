import {
  configuredAdminPathForTest,
  resolveMiddlewareDecision,
} from '@/lib/middlewareLogic';
import {
  SHOCOTTE_PATHNAME_HEADER,
  SHOCOTTE_SEARCH_HEADER,
} from '@/lib/publicBreadcrumbHeaders';
import {
  PUBLIC_LOCALE_COOKIE_MAX_AGE_SECONDS,
  PUBLIC_LOCALE_COOKIE_NAME,
  PUBLIC_LOCALE_HEADER_NAME,
} from '@/lib/publicLocaleCookie';
import { loadPublicLocaleRoutingConfig } from '@/lib/publicLocaleRoutingConfig';
import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';
import { match } from 'ts-pattern';

/**
 * 管理 URL を内部 `/admin/*` へ、公開 CMS slug を `/resolve/*` へ rewrite する。
 * 公開の `/{locale}/…` は無印 path へ rewrite するか主言語なら 301 する。
 * 公開パンくず用に無印 pathname / search を request ヘッダへ載せる。
 *
 * @param request 受信リクエスト
 */
export async function proxy(request: NextRequest): Promise<NextResponse> {
  const adminBase = configuredAdminPathForTest();
  const localeConfig = await loadPublicLocaleRoutingConfig();
  const decision = resolveMiddlewareDecision(
    request.nextUrl.pathname,
    adminBase,
    localeConfig,
  );

  return match(decision)
    .with({ kind: 'notFound' }, () => new NextResponse(null, { status: 404 }))
    .with({ kind: 'redirect' }, ({ location }) => {
      const url = request.nextUrl.clone();
      url.pathname = location;
      return NextResponse.redirect(url, 301);
    })
    .with({ kind: 'rewrite' }, (item) => {
      const requestHeaders = publicRequestHeaders(
        request,
        item.barePathname,
        item.visitorLocale,
      );
      const url = request.nextUrl.clone();
      url.pathname = item.rewriteTo;
      return withVisitorLocaleCookie(
        NextResponse.rewrite(url, {
          request: { headers: requestHeaders },
        }),
        item.visitorLocale,
      );
    })
    .with({ kind: 'next' }, (item) => {
      const requestHeaders = publicRequestHeaders(
        request,
        item.barePathname,
        item.visitorLocale,
      );
      return withVisitorLocaleCookie(
        NextResponse.next({
          request: { headers: requestHeaders },
        }),
        item.visitorLocale,
      );
    })
    .exhaustive();
}

/**
 * 公開 SSR 向けに無印 path と訪問者 locale を request ヘッダへ載せる
 *
 * @param request       受信リクエスト
 * @param barePathname  locale 除去後の pathname
 * @param visitorLocale パス由来の訪問者 locale
 */
function publicRequestHeaders(
  request: NextRequest,
  barePathname: string,
  visitorLocale: string | null,
): Headers {
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set(SHOCOTTE_PATHNAME_HEADER, barePathname);
  requestHeaders.set(SHOCOTTE_SEARCH_HEADER, request.nextUrl.search);
  if (visitorLocale !== null && visitorLocale !== '') {
    requestHeaders.set(PUBLIC_LOCALE_HEADER_NAME, visitorLocale);
  }

  return requestHeaders;
}

/**
 * 応答 Cookie をパス由来 locale に揃える
 *
 * @param response      Next 応答
 * @param visitorLocale パス由来の訪問者 locale
 */
function withVisitorLocaleCookie(
  response: NextResponse,
  visitorLocale: string | null,
): NextResponse {
  if (visitorLocale !== null && visitorLocale !== '') {
    response.cookies.set(PUBLIC_LOCALE_COOKIE_NAME, visitorLocale, {
      path: '/',
      maxAge: PUBLIC_LOCALE_COOKIE_MAX_AGE_SECONDS,
      sameSite: 'lax',
    });
  }

  return response;
}

/**
 * Next は matcher をコンパイル時に静的解析する（関数呼び出し・他モジュール参照不可）。
 * 文字列は `MIDDLEWARE_MATCHER`（`middlewareMatcher.ts`）と同一に保つ
 */
export const config = {
  matcher: [
    '/((?!api(?:/|$)|sanctum(?:/|$)|storage(?:/|$)|_next(?:/|$)|mcp(?:/|$)).*)',
  ],
};
