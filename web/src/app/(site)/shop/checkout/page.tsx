import { buildBreadcrumbItems } from '@/lib/breadcrumb';
import { fetchPublicEcCheckout } from '@/lib/fetchPublicEcCheckout';
import { publicHref } from '@/lib/publicHref';
import {
  createServerPublicTranslate,
  fetchPublicI18n,
} from '@/lib/publicI18nServer';
import { fetchSettings } from '@/lib/settings';
import { metadataFromEcCheckout } from '@/modules/ec/ecCheckoutMetadata';
import { applySiteBreadcrumb } from '@/themes/_shared/breadcrumb/withSiteBreadcrumb';
import { resolveTheme } from '@/themes/_shared/resolveTheme';
import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { match } from 'ts-pattern';

/** チェックアウトは常に動的（セッション） */
export const dynamic = 'force-dynamic';

/**
 * チェックアウトのメタデータ
 */
export async function generateMetadata(): Promise<Metadata> {
  const [settings, publicI18n] = await Promise.all([
    fetchSettings(),
    fetchPublicI18n(),
  ]);
  const t = createServerPublicTranslate(publicI18n);

  return metadataFromEcCheckout(settings, publicI18n, t('ui.ec.checkoutTitle'));
}

/**
 * 公開チェックアウト（/shop/checkout）
 */
export default async function ShopCheckoutPage() {
  const [settings, publicI18n, checkoutResult] = await Promise.all([
    fetchSettings(),
    fetchPublicI18n(),
    fetchPublicEcCheckout(),
  ]);
  const theme = await resolveTheme(settings);
  const t = createServerPublicTranslate(publicI18n);
  const items = buildBreadcrumbItems(settings, [
    { label: t('ui.ec.catalogTitle'), href: '/shop' },
    { label: t('ui.ec.cartTitle'), href: '/shop/cart' },
    { label: t('ui.ec.checkoutTitle') },
  ]);
  const CheckoutPage = theme.ecPages.checkout;

  return match(checkoutResult)
    .with({ kind: 'empty_cart' }, () => {
      redirect(publicHref('/shop/cart', publicI18n));
    })
    .with({ kind: 'login_required' }, () =>
      applySiteBreadcrumb(
        <div className='mx-auto max-w-3xl space-y-4 px-4 py-8 sm:px-6'>
          <h1 className='text-2xl font-bold'>{t('ui.ec.checkoutTitle')}</h1>
          <p className='text-sm text-muted'>
            {t('ui.ec.checkoutLoginRequired')}
          </p>
          <p>
            <Link
              href={publicHref(
                '/member/login?redirect=/shop/checkout',
                publicI18n,
              )}
              className='text-accent hover:underline'
            >
              {t('ui.ec.checkoutLoginLink')}
            </Link>
          </p>
          <p>
            <Link
              href={publicHref('/shop/cart', publicI18n)}
              className='text-sm text-accent hover:underline'
            >
              {t('ui.ec.backToCart')}
            </Link>
          </p>
        </div>,
        items,
        theme.breadcrumbInLayout,
      ),
    )
    .with({ kind: 'ok' }, (r) =>
      applySiteBreadcrumb(
        <CheckoutPage checkout={r.data} />,
        items,
        theme.breadcrumbInLayout,
      ),
    )
    .exhaustive();
}
