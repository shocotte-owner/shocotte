import type { PublicI18nPayload } from '@/lib/publicI18nTypes';
import type { SiteSettings } from '@/lib/settings';
import { buildPublicMetadata } from '@/lib/siteMetadata';
import type { Metadata } from 'next';

/**
 * カートページの Metadata
 *
 * @param settings   サイト設定
 * @param publicI18n 公開 i18n
 * @param cartTitle  見出し
 */
export function metadataFromEcCart(
  settings: SiteSettings,
  publicI18n: PublicI18nPayload,
  cartTitle: string,
): Metadata {
  return buildPublicMetadata({
    title: cartTitle,
    description: cartTitle,
    siteName: settings.siteName,
    canonical: '/shop/cart',
    publicI18n,
  });
}
