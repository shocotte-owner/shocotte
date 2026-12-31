/**
 * 公開パンくず用の pathname / search 解釈
 */
import {
  ARTICLE_BACK_FROM_QUERY,
  ARTICLES_PARENT_PATH,
} from '@/lib/articleBackNav';
import { stripPublicLocalePrefix } from '@/lib/publicLocalePath';

/** パンくずを出さない経路 */
export type PublicBreadcrumbRouteNone = { kind: 'none' };

/** 親記事一覧 */
export type PublicBreadcrumbRouteArticlesList = { kind: 'articles_list' };

/** EC カタログ一覧 */
export type PublicBreadcrumbRouteShopList = { kind: 'shop_list' };

/** EC カート */
export type PublicBreadcrumbRouteShopCart = { kind: 'shop_cart' };

/** EC チェックアウト */
export type PublicBreadcrumbRouteShopCheckout = { kind: 'shop_checkout' };

/** EC 注文完了 */
export type PublicBreadcrumbRouteShopOrderComplete = {
  kind: 'shop_order_complete';
};

/** EC 会員注文履歴一覧 */
export type PublicBreadcrumbRouteShopOrders = { kind: 'shop_orders' };

/** EC 会員送付先 */
export type PublicBreadcrumbRouteShopShipping = { kind: 'shop_shipping' };

/** EC 会員注文詳細 */
export type PublicBreadcrumbRouteShopOrderDetail = {
  kind: 'shop_order_detail';
  orderNumber: string;
};

/** EC 商品詳細 */
export type PublicBreadcrumbRouteShopProduct = {
  kind: 'shop_product';
  slug: string;
};

/** 記事詳細 */
export type PublicBreadcrumbRouteArticleDetail = {
  kind: 'article_detail';
  slug: string;
  from: string | null;
};

/** 公開フォーム */
export type PublicBreadcrumbRouteForm = { kind: 'form'; slug: string };

/** 固定ページ・ハブ等の単一セグメント */
export type PublicBreadcrumbRoutePublicSlug = {
  kind: 'public_slug';
  slug: string;
};

/** 公開パンくずの経路種別 */
export type PublicBreadcrumbRoute =
  | PublicBreadcrumbRouteNone
  | PublicBreadcrumbRouteArticlesList
  | PublicBreadcrumbRouteShopList
  | PublicBreadcrumbRouteShopCart
  | PublicBreadcrumbRouteShopCheckout
  | PublicBreadcrumbRouteShopOrderComplete
  | PublicBreadcrumbRouteShopOrders
  | PublicBreadcrumbRouteShopShipping
  | PublicBreadcrumbRouteShopOrderDetail
  | PublicBreadcrumbRouteShopProduct
  | PublicBreadcrumbRouteArticleDetail
  | PublicBreadcrumbRouteForm
  | PublicBreadcrumbRoutePublicSlug;

/**
 * pathname を正規化する
 *
 * @param pathname 生 pathname
 */
function normalizePathname(pathname: string): string {
  const trimmed = pathname.trim();
  return trimmed === '' ? '/' : trimmed;
}

/**
 * パンくず解釈用に locale プレフィックスを除く。i18n OFF ではそのまま
 *
 * @param pathname         ブラウザ pathname（`/en/about` 可）
 * @param availableLocales 利用中の locale コード
 * @param i18nEnabled      公開多言語が ON か
 */
export function barePathForPublicBreadcrumb(
  pathname: string,
  availableLocales: readonly string[],
  i18nEnabled: boolean,
): string {
  const path = normalizePathname(pathname);
  if (!i18nEnabled) {
    return path;
  }

  return stripPublicLocalePrefix(path, availableLocales).pathname;
}

/**
 * パンくず対象外の path か
 *
 * @param path 正規化済み path
 */
function isBreadcrumbExcludedPath(path: string): boolean {
  return (
    path === '/' ||
    path === '/member' ||
    path.startsWith('/member/') ||
    path === '/admin' ||
    path.startsWith('/admin/') ||
    path === '/api' ||
    path.startsWith('/api/') ||
    path.startsWith('/_next/') ||
    path === '/resolve' ||
    path.startsWith('/resolve/')
  );
}

/**
 * 記事詳細 path を解釈する
 *
 * @param path   正規化済み path
 * @param search クエリ
 */
function matchArticleDetailRoute(
  path: string,
  search: string,
): PublicBreadcrumbRouteArticleDetail | null {
  const articleDetail = path.match(/^\/articles\/([^/]+)\/?$/);
  if (articleDetail?.[1] === undefined) {
    return null;
  }

  const params = new URLSearchParams(
    search.startsWith('?') ? search.slice(1) : search,
  );

  return {
    kind: 'article_detail',
    slug: decodeURIComponent(articleDetail[1]),
    from: params.get(ARTICLE_BACK_FROM_QUERY),
  };
}

/**
 * フォーム path を解釈する
 *
 * @param path 正規化済み path
 */
function matchFormRoute(path: string): PublicBreadcrumbRouteForm | null {
  const formPage = path.match(/^\/forms\/([^/]+)\/?$/);
  if (formPage?.[1] === undefined) {
    return null;
  }

  return {
    kind: 'form',
    slug: decodeURIComponent(formPage[1]),
  };
}

/**
 * 単一セグメントの公開 slug を解釈する
 *
 * @param path 正規化済み path
 */
function matchPublicSlugRoute(
  path: string,
): PublicBreadcrumbRoutePublicSlug | null {
  const single = path.match(/^\/([^/]+)\/?$/);
  if (single?.[1] === undefined) {
    return null;
  }

  return {
    kind: 'public_slug',
    slug: decodeURIComponent(single[1]),
  };
}

/**
 * ショップ一覧・カート・レジ・商品詳細 path を解釈する
 *
 * @param path 正規化済み path
 */
function matchShopBreadcrumbRoute(path: string): PublicBreadcrumbRoute | null {
  if (path === '/shop') {
    return { kind: 'shop_list' };
  }
  if (path === '/shop/cart') {
    return { kind: 'shop_cart' };
  }
  if (path === '/shop/checkout') {
    return { kind: 'shop_checkout' };
  }
  if (path === '/shop/order-complete') {
    return { kind: 'shop_order_complete' };
  }
  if (path === '/shop/orders') {
    return { kind: 'shop_orders' };
  }
  if (path === '/shop/shipping') {
    return { kind: 'shop_shipping' };
  }

  const orderDetail = path.match(/^\/shop\/orders\/([^/]+)\/?$/);
  if (orderDetail?.[1] !== undefined) {
    return {
      kind: 'shop_order_detail',
      orderNumber: decodeURIComponent(orderDetail[1]),
    };
  }

  return matchShopProductRoute(path);
}

/**
 * ショップ商品詳細 path を解釈する
 *
 * @param path 正規化済み path
 */
function matchShopProductRoute(
  path: string,
): PublicBreadcrumbRouteShopProduct | null {
  const product = path.match(/^\/shop\/products\/([^/]+)\/?$/);
  if (product?.[1] === undefined) {
    return null;
  }

  return {
    kind: 'shop_product',
    slug: decodeURIComponent(product[1]),
  };
}

/**
 * 公開 URL からパンくず経路を決める。TOP・会員・管理等は none
 *
 * @param pathname 無印 pathname（locale プレフィックス除去後）
 * @param search   クエリ（先頭 ? 付き可）
 */
export function parsePublicBreadcrumbRoute(
  pathname: string,
  search = '',
): PublicBreadcrumbRoute {
  const path = normalizePathname(pathname);
  if (isBreadcrumbExcludedPath(path)) {
    return { kind: 'none' };
  }

  if (path === ARTICLES_PARENT_PATH) {
    return { kind: 'articles_list' };
  }

  const shopRoute = matchShopBreadcrumbRoute(path);
  if (shopRoute !== null) {
    return shopRoute;
  }

  const articleDetail = matchArticleDetailRoute(path, search);
  if (articleDetail !== null) {
    return articleDetail;
  }

  const formPage = matchFormRoute(path);
  if (formPage !== null) {
    return formPage;
  }

  const publicSlug = matchPublicSlugRoute(path);
  if (publicSlug !== null) {
    return publicSlug;
  }

  return { kind: 'none' };
}
