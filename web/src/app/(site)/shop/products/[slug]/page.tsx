import { buildBreadcrumbItems } from '@/lib/breadcrumb';
import { fetchPublicEcCurrencyFormat } from '@/lib/ecCurrencyServer';
import { normalizeListBackFrom } from '@/lib/listBackNav';
import { publicHref } from '@/lib/publicHref';
import {
  createServerPublicTranslate,
  fetchPublicI18n,
} from '@/lib/publicI18nServer';
import { fetchSettings } from '@/lib/settings';
import { metadataFromEcProduct } from '@/modules/ec/ecProductMetadata';
import { loadEcProductDetailContext } from '@/modules/ec/loadEcProductDetail';
import { applySiteBreadcrumb } from '@/themes/_shared/breadcrumb/withSiteBreadcrumb';
import {
  metadataForPublicMissing,
  triggerPublicMissingHttpNotFound,
} from '@/themes/_shared/pages/renderPublicNotFoundPage';
import { resolveTheme } from '@/themes/_shared/resolveTheme';
import type { Metadata } from 'next';

/** 商品詳細は常に動的 */
export const dynamic = 'force-dynamic';

/** 商品詳細 params */
type Params = { slug: string };

/** 商品詳細 searchParams */
type Search = {
  from?: string | string[];
};

/**
 * from クエリの生値を 1 文字列に揃える
 *
 * @param raw searchParams.from
 */
function rawFromParam(raw: string | string[] | undefined): string | null {
  if (raw === undefined) {
    return null;
  }

  return Array.isArray(raw) ? (raw[0] ?? null) : raw;
}

/**
 * 商品詳細のメタデータ
 *
 * @param params slug
 */
export async function generateMetadata({
  params,
}: {
  params: Promise<Params>;
}): Promise<Metadata> {
  const { slug } = await params;
  const [ctx, settings, publicI18n, ecCurrency] = await Promise.all([
    loadEcProductDetailContext(slug),
    fetchSettings(),
    fetchPublicI18n(),
    fetchPublicEcCurrencyFormat(),
  ]);

  if (ctx === null) {
    return metadataForPublicMissing(settings, publicI18n);
  }

  return metadataFromEcProduct(ctx.product, settings, publicI18n, ecCurrency);
}

/**
 * 公開商品詳細（/shop/products/{slug}）
 *
 * @param params slug
 * @param searchParams from（カタログ相対 URL）
 */
export default async function ShopProductDetailPage({
  params,
  searchParams,
}: {
  params: Promise<Params>;
  searchParams: Promise<Search>;
}) {
  const { slug } = await params;
  const query = await searchParams;
  const [ctx, settings, publicI18n] = await Promise.all([
    loadEcProductDetailContext(slug),
    fetchSettings(),
    fetchPublicI18n(),
  ]);

  if (ctx === null) {
    triggerPublicMissingHttpNotFound();
  }

  const theme = await resolveTheme(settings);
  const t = createServerPublicTranslate(publicI18n);
  const catalogBack =
    normalizeListBackFrom(rawFromParam(query.from)) ?? '/shop';
  const backHref = publicHref(catalogBack, publicI18n);
  const items = buildBreadcrumbItems(settings, [
    { label: t('ui.ec.catalogTitle'), href: catalogBack },
    { label: ctx.product.name },
  ]);
  const ProductDetail = theme.ecPages.productDetail;

  return applySiteBreadcrumb(
    <ProductDetail product={ctx.product} backHref={backHref} />,
    items,
    theme.breadcrumbInLayout,
  );
}
