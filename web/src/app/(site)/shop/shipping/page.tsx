import { fetchSession } from '@/lib/auth';
import { buildBreadcrumbItems } from '@/lib/breadcrumb';
import { fetchPublicMemberEcShippingProfile } from '@/lib/fetchPublicMemberEcShippingProfile';
import { memberShopShippingAdmissionRedirect } from '@/lib/memberShopOrdersAdmission';
import {
  createServerPublicTranslate,
  fetchPublicI18n,
} from '@/lib/publicI18nServer';
import { publicRedirectHref } from '@/lib/publicRedirectHref';
import { fetchSettings } from '@/lib/settings';
import {
  EcShippingProfilePageClient,
  type EcShippingProfileFrom,
} from '@/modules/ec/EcShippingProfilePageClient';
import { metadataFromEcShippingProfile } from '@/modules/ec/ecShippingProfileMetadata';
import { applySiteBreadcrumb } from '@/themes/_shared/breadcrumb/withSiteBreadcrumb';
import { resolveTheme } from '@/themes/_shared/resolveTheme';
import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { match } from 'ts-pattern';

/** 会員送付先は常に動的 */
export const dynamic = 'force-dynamic';

/** 送付先ページの searchParams */
type ShippingSearch = {
  from?: string;
};

/**
 * from クエリを戻りリンク用の値に正規化する
 *
 * @param raw クエリ値
 */
function shippingFromQuery(
  raw: string | undefined,
): EcShippingProfileFrom | null {
  return match(raw)
    .with('checkout', 'account', (value) => value)
    .otherwise(() => null);
}

/**
 * 会員送付先のメタデータ
 */
export async function generateMetadata(): Promise<Metadata> {
  const [settings, publicI18n] = await Promise.all([
    fetchSettings(),
    fetchPublicI18n(),
  ]);
  const t = createServerPublicTranslate(publicI18n);

  return metadataFromEcShippingProfile(
    settings,
    publicI18n,
    t('ui.ec.shippingProfileTitle'),
  );
}

/**
 * 会員送付先編集（/shop/shipping）
 *
 * @param searchParams from=checkout|account のとき参照元への戻りリンクを出す
 */
export default async function ShopShippingPage({
  searchParams,
}: {
  searchParams: Promise<ShippingSearch>;
}) {
  const query = await searchParams;
  const from = shippingFromQuery(query.from);
  const shippingPath =
    from === null ? '/shop/shipping' : `/shop/shipping?from=${from}`;

  const session = await fetchSession();
  const admission = memberShopShippingAdmissionRedirect(session.user);
  if (admission !== null) {
    redirect(await publicRedirectHref(admission));
  }

  const [settings, publicI18n, profile] = await Promise.all([
    fetchSettings(),
    fetchPublicI18n(),
    fetchPublicMemberEcShippingProfile(),
  ]);

  if (profile === null) {
    redirect(
      await publicRedirectHref(
        `/member/login?redirect=${encodeURIComponent(shippingPath)}`,
      ),
    );
  }

  const theme = await resolveTheme(settings);
  const t = createServerPublicTranslate(publicI18n);
  const items = buildBreadcrumbItems(settings, [
    { label: t('ui.ec.catalogTitle'), href: '/shop' },
    { label: t('ui.ec.shippingProfileTitle') },
  ]);

  return applySiteBreadcrumb(
    <EcShippingProfilePageClient initialProfile={profile} from={from} />,
    items,
    theme.breadcrumbInLayout,
  );
}
