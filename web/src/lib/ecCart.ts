/** 公開 EC カートの Wire 型と表示整形 */
import type { EcTaxTreatment } from '@/lib/ecBuyerCountryTax';
import {
  formatEcCurrencyAmount,
  type EcCurrencyFormat,
} from '@/lib/ecCurrency';
import type { PublicEcDiscountOffer } from '@/lib/ecPriceSteps';

/** カート行 1 件 */
export type PublicEcCartLine = {
  productId: number;
  slug: string;
  name: string;
  description: string | null;
  quantity: number;
  stockQuantity: number;
  /** 在庫を減らさない */
  stockUnlimited: boolean;
  /** 数量欄の上限。無いときは null */
  purchaseQuantityCap: number | null;
  /** 一度に購入できる数。未設定は null */
  maxPurchaseQuantity: number | null;
  fulfillmentType: 'physical' | 'digital';
  unitPrice: number;
  /** 元の単価 */
  originalUnitPrice?: number;
  /** キャンペーン後の単価 */
  campaignUnitPrice?: number;
  /** 個別割引後の単価 */
  discountedUnitPrice?: number;
  /** この行で個別割引が付く個数 */
  individuallyDiscountedQuantity?: number;
  /** かかっている全体キャンペーン */
  campaignOffer?: PublicEcDiscountOffer | null;
  /** かかっている商品別割引 */
  productOffer?: PublicEcDiscountOffer | null;
  taxRatePercent: string;
  lineSubtotal: number;
  lineTax: number;
  lineTotal: number;
};

/** 公開カート全体 */
export type PublicEcCart = {
  lines: PublicEcCartLine[];
  currencyCode: string;
  /** 記号・名称。未設定は null（コードを末尾） */
  currencyDisplay: 'symbol' | 'name' | null;
  priceTaxMode: string;
  /** 購入者の国・地域による消費税の扱い */
  taxTreatment: EcTaxTreatment;
  shippingMode: string;
  requiresShipping: boolean;
  shippingResolved: boolean;
  shippingAmount: number | null;
  itemsSubtotal: number;
  itemsTax: number;
  itemsTotal: number;
  grandTotal: number | null;
};

/**
 * 金額を通貨設定どおりに整形する
 *
 * @param amount 整数金額
 * @param _locale 互換。通貨の前後には使わない
 * @param format 通貨コードと表示。省略時は JPY を末尾
 */
export function formatPublicEcCartAmount(
  amount: number,
  _locale: string,
  format?: EcCurrencyFormat,
): string {
  return formatEcCurrencyAmount(
    amount,
    format?.currencyCode ?? 'JPY',
    format?.currencyDisplay ?? null,
  );
}

/**
 * カートが持つ通貨コードと表示
 *
 * @param cart 公開カート
 */
export function publicEcCartCurrency(cart: PublicEcCart): EcCurrencyFormat {
  return {
    currencyCode: cart.currencyCode,
    currencyDisplay: cart.currencyDisplay,
  };
}
