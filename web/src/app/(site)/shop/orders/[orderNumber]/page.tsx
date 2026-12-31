import { fetchSession } from '@/lib/auth';
import { buildBreadcrumbItems } from '@/lib/breadcrumb';
import { fetchPublicMemberEcOrder } from '@/lib/ecMemberOrders';
import { memberShopOrdersAdmissionRedirect } from '@/lib/memberShopOrdersAdmission';
import {
  createServerPublicTranslate,
  fetchPublicI18n,
} from '@/lib/publicI18nServer';
import { publicRedirectHref } from '@/lib/publicRedirectHref';
import { fetchSettings } from '@/lib/settings';
import { metadataFromEcMemberOrderDetail } from '@/modules/ec/ecOrderHistoryMetadata';
import { applySiteBreadcrumb } from '@/themes/_shared/breadcrumb/withSiteBreadcrumb';
import { triggerPublicMissingHttpNotFound } from '@/themes/_shared/pages/renderPublicNotFoundPage';
import { resolveTheme } from '@/themes/_shared/resolveTheme';
import type { Metadata } from 'next';
import { redirect } from 'next/navigation';

/** 会員注文詳細は常に動的 */
export const dynamic = 'force-dynamic';

/**
 * 会員注文詳細のメタデータ
 *
 * @param params 注文番号
 */
export async function generateMetadata({
  params,
}: {
  params: Promise<{ orderNumber: string }>;
}): Promise<Metadata> {
  const { orderNumber } = await params;
  const [settings, publicI18n] = await Promise.all([
    fetchSettings(),
    fetchPublicI18n(),
  ]);
  const t = createServerPublicTranslate(publicI18n);

  return metadataFromEcMemberOrderDetail(
    settings,
    publicI18n,
    t('ui.ec.orderDetailTitle'),
    orderNumber,
  );
}

/**
 * 会員注文詳細（/shop/orders/{orderNumber}）
 *
 * @param params 注文番号
 */
export default async function ShopOrderDetailPage({
  params,
}: {
  params: Promise<{ orderNumber: string }>;
}) {
  const session = await fetchSession();
  const admission = memberShopOrdersAdmissionRedirect(session.user);
  if (admission !== null) {
    redirect(await publicRedirectHref(admission));
  }

  const { orderNumber } = await params;
  const [settings, publicI18n, order] = await Promise.all([
    fetchSettings(),
    fetchPublicI18n(),
    fetchPublicMemberEcOrder(orderNumber),
  ]);

  if (order === null) {
    triggerPublicMissingHttpNotFound();
  }

  const theme = await resolveTheme(settings);
  const t = createServerPublicTranslate(publicI18n);
  const items = buildBreadcrumbItems(settings, [
    { label: t('ui.ec.catalogTitle'), href: '/shop' },
    { label: t('ui.ec.orderHistoryTitle'), href: '/shop/orders' },
    { label: order.orderNumber },
  ]);
  const OrderDetail = theme.ecPages.orderDetail;

  return applySiteBreadcrumb(
    <OrderDetail
      order={order}
      locale={publicI18n.locale}
      t={t}
      publicI18n={publicI18n}
    />,
    items,
    theme.breadcrumbInLayout,
  );
}
