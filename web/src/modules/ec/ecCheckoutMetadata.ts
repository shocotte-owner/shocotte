import type { PublicI18nPayload } from '@/lib/publicI18nTypes';
import type { SiteSettings } from '@/lib/settings';
import { buildPublicMetadata } from '@/lib/siteMetadata';
import type { Metadata } from 'next';

/**
 * チェックアウトページの Metadata
 *
 * @param settings       サイト設定
 * @param publicI18n     公開 i18n
 * @param checkoutTitle  見出し
 */
export function metadataFromEcCheckout(
  settings: SiteSettings,
  publicI18n: PublicI18nPayload,
  checkoutTitle: string,
): Metadata {
  return buildPublicMetadata({
    title: checkoutTitle,
    description: checkoutTitle,
    siteName: settings.siteName,
    canonical: '/shop/checkout',
    publicI18n,
  });
}
