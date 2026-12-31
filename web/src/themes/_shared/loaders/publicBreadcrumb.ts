/**
 * 公開パンくず items を URL から組み立てる
 */
import { buildBreadcrumbItems, type BreadcrumbItem } from '@/lib/breadcrumb';
import {
  SHOCOTTE_PATHNAME_HEADER,
  SHOCOTTE_SEARCH_HEADER,
} from '@/lib/publicBreadcrumbHeaders';
import {
  barePathForPublicBreadcrumb,
  parsePublicBreadcrumbRoute,
  type PublicBreadcrumbRoute,
} from '@/lib/publicBreadcrumbPath';
import type { PublicTranslateFn } from '@/lib/publicI18nHelpers';
import {
  createServerPublicTranslate,
  fetchPublicI18n,
} from '@/lib/publicI18nServer';
import { fetchSettings, type SiteSettings } from '@/lib/settings';
import { loadEcProductDetailContext } from '@/modules/ec/loadEcProductDetail';
import { headers } from 'next/headers';
import { cache } from 'react';
import { match, P } from 'ts-pattern';
import { loadArticleDetailContext } from './articleDetail';
import { loadArticleListContext } from './articleList';
import { loadPublicSlugPageContext } from './publicSlugPage';

/**
 * EC ショップ系パンくず（一覧〜注文詳細）
 *
 * @param route    ショップ経路
 * @param settings サイト設定
 * @param t        翻訳
 */
async function shopBreadcrumbItems(
  route: Extract<
    PublicBreadcrumbRoute,
    | { kind: 'shop_list' }
    | { kind: 'shop_cart' }
    | { kind: 'shop_checkout' }
    | { kind: 'shop_order_complete' }
    | { kind: 'shop_orders' }
    | { kind: 'shop_shipping' }
    | { kind: 'shop_order_detail' }
    | { kind: 'shop_product' }
  >,
  settings: SiteSettings,
  t: PublicTranslateFn,
): Promise<BreadcrumbItem[] | null> {
  return match(route)
    .with({ kind: 'shop_list' }, () =>
      buildBreadcrumbItems(settings, [{ label: t('ui.ec.catalogTitle') }]),
    )
    .with({ kind: 'shop_cart' }, () =>
      buildBreadcrumbItems(settings, [
        { label: t('ui.ec.catalogTitle'), href: '/shop' },
        { label: t('ui.ec.cartTitle') },
      ]),
    )
    .with({ kind: 'shop_checkout' }, () =>
      buildBreadcrumbItems(settings, [
        { label: t('ui.ec.catalogTitle'), href: '/shop' },
        { label: t('ui.ec.cartTitle'), href: '/shop/cart' },
        { label: t('ui.ec.checkoutTitle') },
      ]),
    )
    .with({ kind: 'shop_order_complete' }, () =>
      buildBreadcrumbItems(settings, [
        { label: t('ui.ec.catalogTitle'), href: '/shop' },
        { label: t('ui.ec.orderCompleteTitle') },
      ]),
    )
    .with({ kind: 'shop_orders' }, () =>
      buildBreadcrumbItems(settings, [
        { label: t('ui.ec.catalogTitle'), href: '/shop' },
        { label: t('ui.ec.orderHistoryTitle') },
      ]),
    )
    .with({ kind: 'shop_shipping' }, () =>
      buildBreadcrumbItems(settings, [
        { label: t('ui.ec.catalogTitle'), href: '/shop' },
        { label: t('ui.ec.shippingProfileTitle') },
      ]),
    )
    .with({ kind: 'shop_order_detail' }, (r) =>
      buildBreadcrumbItems(settings, [
        { label: t('ui.ec.catalogTitle'), href: '/shop' },
        { label: t('ui.ec.orderHistoryTitle'), href: '/shop/orders' },
        { label: r.orderNumber },
      ]),
    )
    .with({ kind: 'shop_product' }, async (r) => {
      const ctx = await loadEcProductDetailContext(r.slug);
      if (ctx === null) {
        return null;
      }

      return buildBreadcrumbItems(settings, [
        { label: t('ui.ec.catalogTitle'), href: '/shop' },
        { label: ctx.product.name },
      ]);
    })
    .exhaustive();
}

/**
 * pathname / search から公開パンくず items を組み立てる。OFF／対象外なら null
 *
 * @param pathname ブラウザ pathname（locale 付き可）
 * @param search   クエリ（先頭 ? 付き可）
 */
export async function resolvePublicBreadcrumbItems(
  pathname: string,
  search = '',
): Promise<BreadcrumbItem[] | null> {
  const [settings, publicI18n] = await Promise.all([
    fetchSettings(),
    fetchPublicI18n(),
  ]);
  const t = createServerPublicTranslate(publicI18n);
  const route = parsePublicBreadcrumbRoute(
    barePathForPublicBreadcrumb(
      pathname,
      publicI18n.availableLocales.map((item) => item.code),
      publicI18n.i18nEnabled,
    ),
    search,
  );

  return match(route)
    .with({ kind: 'none' }, () => null)
    .with({ kind: 'articles_list' }, async () => {
      const ctx = await loadArticleListContext();
      if (ctx === null) {
        return null;
      }

      return buildBreadcrumbItems(settings, [{ label: ctx.title }]);
    })
    .with(
      {
        kind: P.union(
          'shop_list',
          'shop_cart',
          'shop_checkout',
          'shop_order_complete',
          'shop_orders',
          'shop_shipping',
          'shop_order_detail',
          'shop_product',
        ),
      },
      (r) => shopBreadcrumbItems(r, settings, t),
    )
    .with({ kind: 'article_detail' }, async (r) => {
      const ctx = await loadArticleDetailContext(r.slug, r.from);
      if (ctx === null) {
        return null;
      }

      return buildBreadcrumbItems(settings, [
        { label: ctx.backLabel, href: ctx.backHref },
        { label: ctx.article.title },
      ]);
    })
    .with({ kind: 'form' }, async (r) => {
      const ctx = await loadPublicSlugPageContext(r.slug);
      if (ctx?.formPage === undefined) {
        return null;
      }

      return buildBreadcrumbItems(settings, [
        { label: ctx.formPage.form.title },
      ]);
    })
    .with({ kind: 'public_slug' }, async (r) => {
      const ctx = await loadPublicSlugPageContext(r.slug);
      if (ctx === null) {
        return null;
      }

      return match(ctx)
        .with({ kind: 'page', staticPage: P.not(P.nullish) }, (c) =>
          buildBreadcrumbItems(settings, [{ label: c.staticPage.page.title }]),
        )
        .with({ kind: 'articles_hub', articlesHub: P.not(P.nullish) }, (c) =>
          buildBreadcrumbItems(settings, [{ label: c.articlesHub.title }]),
        )
        .with({ kind: 'form', formPage: P.not(P.nullish) }, (c) =>
          buildBreadcrumbItems(settings, [{ label: c.formPage.form.title }]),
        )
        .otherwise(() => null);
    })
    .exhaustive();
}

/**
 * リクエストヘッダの公開パンくず items（layout SSR 用）
 */
export const loadPublicBreadcrumbItems = cache(
  async (): Promise<BreadcrumbItem[] | null> => {
    const h = await headers();
    const pathname = h.get(SHOCOTTE_PATHNAME_HEADER) ?? '/';
    const search = h.get(SHOCOTTE_SEARCH_HEADER) ?? '';

    return resolvePublicBreadcrumbItems(pathname, search);
  },
);
