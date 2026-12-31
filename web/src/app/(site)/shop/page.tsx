import { buildBreadcrumbItems } from '@/lib/breadcrumb';
import {
  createServerPublicTranslate,
  fetchPublicI18n,
} from '@/lib/publicI18nServer';
import { fetchSettings } from '@/lib/settings';
import { metadataFromEcProductList } from '@/modules/ec/ecProductMetadata';
import { loadEcProductListContext } from '@/modules/ec/loadEcProductList';
import { applySiteBreadcrumb } from '@/themes/_shared/breadcrumb/withSiteBreadcrumb';
import {
  metadataForPublicMissing,
  triggerPublicMissingHttpNotFound,
} from '@/themes/_shared/pages/renderPublicNotFoundPage';
import { resolveTheme } from '@/themes/_shared/resolveTheme';
import type { Metadata } from 'next';

/** 公開カタログは常に動的 */
export const dynamic = 'force-dynamic';

/** カタログ一覧の searchParams */
type Search = {
  page?: string | string[];
  q?: string | string[];
};

/**
 * カタログ一覧のメタデータ
 *
 * @param searchParams クエリ（page / q）
 */
export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<Search>;
}): Promise<Metadata> {
  const query = await searchParams;
  const [settings, ctx, publicI18n] = await Promise.all([
    fetchSettings(),
    loadEcProductListContext(query.page, query.q),
    fetchPublicI18n(),
  ]);

  if (ctx === null) {
    return metadataForPublicMissing(settings, publicI18n);
  }

  const t = createServerPublicTranslate(publicI18n);

  return metadataFromEcProductList(
    settings,
    publicI18n,
    t('ui.ec.catalogTitle'),
  );
}

/**
 * 公開カタログ一覧（/shop）
 *
 * @param searchParams クエリ（page / q）
 */
export default async function ShopCatalogPage({
  searchParams,
}: {
  searchParams: Promise<Search>;
}) {
  const query = await searchParams;
  const [settings, ctx, publicI18n] = await Promise.all([
    fetchSettings(),
    loadEcProductListContext(query.page, query.q),
    fetchPublicI18n(),
  ]);

  if (ctx === null) {
    triggerPublicMissingHttpNotFound();
  }

  const theme = await resolveTheme(settings);
  const t = createServerPublicTranslate(publicI18n);
  const items = buildBreadcrumbItems(settings, [
    { label: t('ui.ec.catalogTitle') },
  ]);
  const ProductList = theme.ecPages.productList;

  return applySiteBreadcrumb(
    <ProductList
      products={ctx.products}
      q={ctx.q}
      title={t('ui.ec.catalogTitle')}
    />,
    items,
    theme.breadcrumbInLayout,
  );
}
