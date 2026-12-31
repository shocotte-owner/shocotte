import { fetchSession } from '@/lib/auth';
import { buildBreadcrumbItems } from '@/lib/breadcrumb';
import { fetchPublicEcOrderComplete } from '@/lib/fetchPublicEcOrderComplete';
import {
  createServerPublicTranslate,
  fetchPublicI18n,
} from '@/lib/publicI18nServer';
import { fetchSettings } from '@/lib/settings';
import { isMemberRegistrationAvailable } from '@/lib/siteSettingsShared';
import { EcOrderCompleteUnavailable } from '@/modules/ec/EcOrderCompleteView';
import { metadataFromEcOrderComplete } from '@/modules/ec/ecOrderCompleteMetadata';
import { applySiteBreadcrumb } from '@/themes/_shared/breadcrumb/withSiteBreadcrumb';
import { resolveTheme } from '@/themes/_shared/resolveTheme';
import type { Metadata } from 'next';
import { match } from 'ts-pattern';

/** 注文完了はセッション依存のため常に動的 */
export const dynamic = 'force-dynamic';

/**
 * 注文完了のメタデータ
 */
export async function generateMetadata(): Promise<Metadata> {
  const [settings, publicI18n] = await Promise.all([
    fetchSettings(),
    fetchPublicI18n(),
  ]);
  const t = createServerPublicTranslate(publicI18n);

  return metadataFromEcOrderComplete(
    settings,
    publicI18n,
    t('ui.ec.orderCompleteTitle'),
  );
}

/**
 * 公開注文完了（/shop/order-complete）
 */
export default async function ShopOrderCompletePage() {
  const [settings, publicI18n, orderResult, session] = await Promise.all([
    fetchSettings(),
    fetchPublicI18n(),
    fetchPublicEcOrderComplete(),
    fetchSession(),
  ]);
  const theme = await resolveTheme(settings);
  const t = createServerPublicTranslate(publicI18n);
  const items = buildBreadcrumbItems(settings, [
    { label: t('ui.ec.catalogTitle'), href: '/shop' },
    { label: t('ui.ec.orderCompleteTitle') },
  ]);
  const memberLoggedIn =
    session.user !== null && !session.user.canAccessBackend;
  const showGuestRegister =
    session.user === null && isMemberRegistrationAvailable(settings);
  const OrderComplete = theme.ecPages.orderComplete;

  const body = match(orderResult)
    .with({ kind: 'ok' }, (r) => (
      <OrderComplete
        order={r.data}
        locale={publicI18n.locale}
        t={t}
        publicI18n={publicI18n}
        memberLoggedIn={memberLoggedIn}
        showGuestRegister={showGuestRegister}
      />
    ))
    .with({ kind: 'unavailable' }, () => (
      <EcOrderCompleteUnavailable t={t} publicI18n={publicI18n} />
    ))
    .exhaustive();

  return applySiteBreadcrumb(body, items, theme.breadcrumbInLayout);
}
