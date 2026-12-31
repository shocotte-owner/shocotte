import { fetchSession } from '@/lib/auth';
import { buildBreadcrumbItems } from '@/lib/breadcrumb';
import { fetchPublicMemberEcOrders } from '@/lib/ecMemberOrders';
import { memberShopOrdersAdmissionRedirect } from '@/lib/memberShopOrdersAdmission';
import {
  createServerPublicTranslate,
  fetchPublicI18n,
} from '@/lib/publicI18nServer';
import { publicRedirectHref } from '@/lib/publicRedirectHref';
import { fetchSettings } from '@/lib/settings';
import { metadataFromEcOrderHistory } from '@/modules/ec/ecOrderHistoryMetadata';
import { applySiteBreadcrumb } from '@/themes/_shared/breadcrumb/withSiteBreadcrumb';
import { parsePublicListPage } from '@/themes/_shared/loaders/resolveSlug';
import { resolveTheme } from '@/themes/_shared/resolveTheme';
import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { match } from 'ts-pattern';

/** 会員注文履歴は常に動的 */
export const dynamic = 'force-dynamic';

/** 一覧の searchParams */
type Search = {
  page?: string | string[];
  from?: string | string[];
};

/**
 * from クエリを戻りリンク用に正規化する
 *
 * @param raw クエリ値
 */
function orderHistoryFromQuery(
  raw: string | string[] | undefined,
): 'account' | null {
  const value = Array.isArray(raw) ? raw[0] : raw;

  return match(value)
    .with('account', () => 'account' as const)
    .otherwise(() => null);
}

/**
 * 会員注文履歴のメタデータ
 */
export async function generateMetadata(): Promise<Metadata> {
  const [settings, publicI18n] = await Promise.all([
    fetchSettings(),
    fetchPublicI18n(),
  ]);
  const t = createServerPublicTranslate(publicI18n);

  return metadataFromEcOrderHistory(
    settings,
    publicI18n,
    t('ui.ec.orderHistoryTitle'),
  );
}

/**
 * 会員注文履歴（/shop/orders）
 *
 * @param searchParams クエリ（page・from=account）
 */
export default async function ShopOrdersPage({
  searchParams,
}: {
  searchParams: Promise<Search>;
}) {
  const query = await searchParams;
  const from = orderHistoryFromQuery(query.from);
  const ordersPath =
    from === null ? '/shop/orders' : '/shop/orders?from=account';

  const session = await fetchSession();
  const admission = memberShopOrdersAdmissionRedirect(session.user);
  if (admission !== null) {
    redirect(await publicRedirectHref(admission));
  }

  const page = parsePublicListPage(query.page);
  const [settings, publicI18n, orders] = await Promise.all([
    fetchSettings(),
    fetchPublicI18n(),
    fetchPublicMemberEcOrders(page),
  ]);

  if (orders === null) {
    redirect(
      await publicRedirectHref(
        `/member/login?redirect=${encodeURIComponent(ordersPath)}`,
      ),
    );
  }

  const theme = await resolveTheme(settings);
  const t = createServerPublicTranslate(publicI18n);
  const items = buildBreadcrumbItems(settings, [
    { label: t('ui.ec.catalogTitle'), href: '/shop' },
    { label: t('ui.ec.orderHistoryTitle') },
  ]);
  const OrderHistory = theme.ecPages.orderHistory;

  return applySiteBreadcrumb(
    <OrderHistory
      orders={orders}
      locale={publicI18n.locale}
      t={t}
      publicI18n={publicI18n}
      from={from}
    />,
    items,
    theme.breadcrumbInLayout,
  );
}
