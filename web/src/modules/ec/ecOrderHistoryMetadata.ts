import type { PublicI18nPayload } from '@/lib/publicI18nTypes';
import type { SiteSettings } from '@/lib/settings';
import { buildPublicMetadata } from '@/lib/siteMetadata';
import type { Metadata } from 'next';

/**
 * 会員注文履歴一覧の Metadata
 *
 * @param settings   サイト設定
 * @param publicI18n 公開 i18n
 * @param title      見出し
 */
export function metadataFromEcOrderHistory(
  settings: SiteSettings,
  publicI18n: PublicI18nPayload,
  title: string,
): Metadata {
  return {
    ...buildPublicMetadata({
      title,
      description: title,
      siteName: settings.siteName,
      canonical: '/shop/orders',
      publicI18n,
    }),
    robots: { index: false, follow: false },
  };
}

/**
 * 会員注文詳細の Metadata
 *
 * @param settings    サイト設定
 * @param publicI18n  公開 i18n
 * @param title       見出し
 * @param orderNumber 注文番号
 */
export function metadataFromEcMemberOrderDetail(
  settings: SiteSettings,
  publicI18n: PublicI18nPayload,
  title: string,
  orderNumber: string,
): Metadata {
  return {
    ...buildPublicMetadata({
      title,
      description: title,
      siteName: settings.siteName,
      canonical: `/shop/orders/${encodeURIComponent(orderNumber)}`,
      publicI18n,
    }),
    robots: { index: false, follow: false },
  };
}
