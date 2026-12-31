import type { PublicI18nPayload } from '@/lib/publicI18nTypes';
import type { SiteSettings } from '@/lib/settings';
import { buildPublicMetadata } from '@/lib/siteMetadata';
import type { Metadata } from 'next';

/**
 * ゲスト継続ユニーク領収の Metadata（noindex）
 *
 * @param settings   サイト設定
 * @param publicI18n 公開 i18n
 * @param title      見出し
 * @param token      領収トークン
 */
export function metadataFromEcGuestReceipt(
  settings: SiteSettings,
  publicI18n: PublicI18nPayload,
  title: string,
  token: string,
): Metadata {
  return {
    ...buildPublicMetadata({
      title,
      description: title,
      siteName: settings.siteName,
      canonical: `/shop/receipts/${encodeURIComponent(token)}`,
      publicI18n,
    }),
    robots: { index: false, follow: false },
  };
}
