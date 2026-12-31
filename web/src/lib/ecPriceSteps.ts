import {
  formatEcCurrencyAmount,
  type EcCurrencyDisplay,
} from '@/lib/ecCurrency';

/** かかっている割引の指定 */
export type PublicEcDiscountOffer = {
  kind: 'percent' | 'amount';
  percent?: string | null;
  amount?: number | null;
  /** PHP が決めた、価格の先頭に出す表示名 */
  label?: string | null;
};

/**
 * キャンペーンと商品別の表示名。PHP が返した label をそのまま使う
 *
 * @param campaignOffer 全体キャンペーン
 * @param productOffer 商品別割引
 * @param discountedCount 個別割引が付く個数。0 のときは商品別を出さない
 */
export function publicEcOfferLabels(
  campaignOffer: PublicEcDiscountOffer | null | undefined,
  productOffer: PublicEcDiscountOffer | null | undefined,
  discountedCount?: number,
): string[] {
  const parts: string[] = [];
  if (campaignOffer?.label) {
    parts.push(campaignOffer.label);
  }
  if (productOffer?.label && discountedCount !== 0) {
    parts.push(productOffer.label);
  }

  return parts;
}

/**
 * 割引の指定を 10% または通貨つき金額にする
 *
 * @param offer かかっている割引
 * @param currencyCode 通貨コード
 * @param display 記号、名称、または未設定
 */
export function formatPublicEcOfferValue(
  offer: PublicEcDiscountOffer,
  currencyCode: string,
  display: EcCurrencyDisplay,
): string {
  if (offer.kind === 'percent') {
    const parsed = Number(offer.percent);
    const number = Number.isFinite(parsed)
      ? new Intl.NumberFormat('en', { maximumFractionDigits: 2 }).format(parsed)
      : '0';

    return `${number}%`;
  }

  return formatEcCurrencyAmount(offer.amount ?? 0, currencyCode, display);
}
