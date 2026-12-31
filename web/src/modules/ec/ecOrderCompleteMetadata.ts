import type { PublicI18nPayload } from '@/lib/publicI18nTypes';
import type { SiteSettings } from '@/lib/settings';
import { buildPublicMetadata } from '@/lib/siteMetadata';
import type { Metadata } from 'next';

/**
 * 注文完了ページの Metadata
 *
 * @param settings サイト設定
 * @param publicI18n 公開 i18n
 * @param title 見出し
 */
export function metadataFromEcOrderComplete(
  settings: SiteSettings,
  publicI18n: PublicI18nPayload,
  title: string,
): Metadata {
  return buildPublicMetadata({
    title,
    description: title,
    siteName: settings.siteName,
    canonical: '/shop/order-complete',
    publicI18n,
  });
}
