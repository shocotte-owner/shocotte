import type { EcCurrencyFormat } from '@/lib/ecCurrency';
import { formatPublicEcPrice, type PublicEcProduct } from '@/lib/ecProducts';
import type { PublicI18nPayload } from '@/lib/publicI18nTypes';
import type { SiteSettings } from '@/lib/settings';
import { buildPublicMetadata, plainTextFromHtml } from '@/lib/siteMetadata';
import type { Metadata } from 'next';

/**
 * カタログ一覧の Metadata
 *
 * @param settings   サイト設定
 * @param publicI18n 公開 i18n
 * @param listTitle  一覧見出し
 */
export function metadataFromEcProductList(
  settings: SiteSettings,
  publicI18n: PublicI18nPayload,
  listTitle: string,
): Metadata {
  return buildPublicMetadata({
    title: listTitle,
    description: listTitle,
    siteName: settings.siteName,
    canonical: '/shop',
    publicI18n,
  });
}

/**
 * 商品詳細の Metadata
 *
 * @param product    公開商品
 * @param settings   サイト設定
 * @param publicI18n 公開 i18n
 * @param ecCurrency
 */
export function metadataFromEcProduct(
  product: PublicEcProduct,
  settings: SiteSettings,
  publicI18n: PublicI18nPayload,
  ecCurrency?: EcCurrencyFormat,
): Metadata {
  const priceLabel = formatPublicEcPrice(
    product.discountedPrice ?? product.price,
    publicI18n.locale,
    ecCurrency,
  );
  const description =
    plainTextFromHtml(product.description) || `${product.name} · ${priceLabel}`;

  return buildPublicMetadata({
    title: product.name,
    description,
    siteName: settings.siteName,
    canonical: `/shop/products/${product.slug}`,
    publicI18n,
  });
}
