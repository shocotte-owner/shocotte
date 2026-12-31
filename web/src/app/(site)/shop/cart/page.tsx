import { buildBreadcrumbItems } from '@/lib/breadcrumb';
import { fetchPublicEcCart } from '@/lib/fetchPublicEcCart';
import {
  createServerPublicTranslate,
  fetchPublicI18n,
} from '@/lib/publicI18nServer';
import { fetchSettings } from '@/lib/settings';
import { metadataFromEcCart } from '@/modules/ec/ecCartMetadata';
import { applySiteBreadcrumb } from '@/themes/_shared/breadcrumb/withSiteBreadcrumb';
import { resolveTheme } from '@/themes/_shared/resolveTheme';
import type { Metadata } from 'next';

/** カートは常に動的（セッション） */
export const dynamic = 'force-dynamic';

/**
 * カートのメタデータ
 */
export async function generateMetadata(): Promise<Metadata> {
  const [settings, publicI18n] = await Promise.all([
    fetchSettings(),
    fetchPublicI18n(),
  ]);
  const t = createServerPublicTranslate(publicI18n);

  return metadataFromEcCart(settings, publicI18n, t('ui.ec.cartTitle'));
}

/**
 * 公開カート（/shop/cart）
 */
export default async function ShopCartPage() {
  const [settings, publicI18n, cart] = await Promise.all([
    fetchSettings(),
    fetchPublicI18n(),
    fetchPublicEcCart(),
  ]);
  const theme = await resolveTheme(settings);
  const t = createServerPublicTranslate(publicI18n);
  const items = buildBreadcrumbItems(settings, [
    { label: t('ui.ec.catalogTitle'), href: '/shop' },
    { label: t('ui.ec.cartTitle') },
  ]);
  const CartPage = theme.ecPages.cart;

  return applySiteBreadcrumb(
    <CartPage cart={cart} />,
    items,
    theme.breadcrumbInLayout,
  );
}
