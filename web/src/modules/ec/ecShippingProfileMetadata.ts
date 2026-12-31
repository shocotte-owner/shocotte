import type { PublicI18nPayload } from '@/lib/publicI18nTypes';
import type { SiteSettings } from '@/lib/settings';
import { buildPublicMetadata } from '@/lib/siteMetadata';
import type { Metadata } from 'next';

/**
 * 会員送付先編集の Metadata
 *
 * @param settings   サイト設定
 * @param publicI18n 公開 i18n
 * @param title      見出し
 */
export function metadataFromEcShippingProfile(
  settings: SiteSettings,
  publicI18n: PublicI18nPayload,
  title: string,
): Metadata {
  return {
    ...buildPublicMetadata({
      title,
      description: title,
      siteName: settings.siteName,
      canonical: '/shop/shipping',
      publicI18n,
    }),
    robots: { index: false, follow: false },
  };
}
