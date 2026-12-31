import { isEcFullyUntaxed, isEcUntaxedLine } from '@/lib/ecBuyerCountryTax';
import type { EcCurrencyDisplay } from '@/lib/ecCurrency';
import {
  formatPublicEcOfferValue,
  type PublicEcDiscountOffer,
} from '@/lib/ecPriceSteps';
import {
  resolveTranslatableString,
  wireToLocaleMap,
} from '@/lib/translatableContent';
import { formatEcOrderAmount } from '@/modules/ec/ecOrderStatus';
import type { EcOrderDetail, EcOrderItem } from '@/modules/ec/types';
import type { ReactNode } from 'react';

/** 空でないラベル／値の定義リスト */
export function EcOrderDetailRows({
  rows,
}: {
  rows: readonly { label: string; value: ReactNode }[];
}) {
  const visible = rows.filter((row) => {
    if (row.value === null || row.value === undefined) {
      return false;
    }

    return row.value !== '';
  });

  if (visible.length === 0) {
    return null;
  }

  return (
    <dl className='grid gap-x-4 gap-y-2 sm:grid-cols-[10rem_1fr]'>
      {visible.map((row) => (
        <div key={row.label} className='contents'>
          <dt className='text-sm text-slate-500'>{row.label}</dt>
          <dd className='text-sm text-slate-900'>{row.value}</dd>
        </div>
      ))}
    </dl>
  );
}

/** 注文明細の商品名を表示用に解決する */
export function displayOrderItemName(
  item: EcOrderItem,
  locale: string,
): string {
  const map = wireToLocaleMap(item.productName, locale);

  return resolveTranslatableString(map, locale, locale) || item.productSlug;
}

/** 明細の提供区分ラベル */
export function displayOrderItemFulfillmentLabel(
  item: EcOrderItem,
  t: (key: string) => string,
): string {
  return item.fulfillmentType === 'digital'
    ? t('ui.ec.productFulfillmentDigital')
    : t('ui.ec.productFulfillmentPhysical');
}

/** 明細のデジタル提供案内（スナップショット）を表示用に解決する */
export function displayOrderItemDigitalAccess(
  item: EcOrderItem,
  locale: string,
): string | null {
  if (item.fulfillmentType !== 'digital' || item.digitalAccessHtml === null) {
    return null;
  }
  const map = wireToLocaleMap(item.digitalAccessHtml, locale);
  const text = resolveTranslatableString(map, locale, locale);

  return text === '' ? null : text;
}

/** 注文の通貨コードと、現在の通貨表示で金額を整形する */
export function formatOrderDetailAmount(
  order: EcOrderDetail,
  value: number,
  display: EcCurrencyDisplay = null,
): string {
  return formatEcOrderAmount(value, order.currencyCode, display);
}

/**
 * 確定時に保存した割引の指定を 10%OFF か金額OFF にする
 *
 * @param offer 保存した指定。無いときは null
 * @param currencyCode 通貨コード
 * @param currencyDisplay 記号、名称、または未設定
 */
export function orderDiscountOfferText(
  offer: PublicEcDiscountOffer | null,
  currencyCode: string,
  currencyDisplay: EcCurrencyDisplay,
): string | null {
  if (offer === null) {
    return null;
  }

  return `${formatPublicEcOfferValue(offer, currencyCode, currencyDisplay)}OFF`;
}

/** 確定時に保存した価格の内訳。古い注文は出さない */
export function EcOrderItemPriceSnapshot({
  currencyCode,
  originalUnitPrice,
  campaignUnitPrice,
  discountedUnitPrice,
  individuallyDiscountedQuantity,
  campaignOffer,
  productOffer,
  t,
  currencyDisplay,
}: {
  currencyCode: string;
  originalUnitPrice: number | null;
  campaignUnitPrice: number | null;
  discountedUnitPrice: number | null;
  individuallyDiscountedQuantity: number | null;
  campaignOffer: PublicEcDiscountOffer | null;
  productOffer: PublicEcDiscountOffer | null;
  t: (key: string, params?: Record<string, string | number>) => string;
  currencyDisplay: EcCurrencyDisplay;
}) {
  if (
    originalUnitPrice === null ||
    campaignUnitPrice === null ||
    discountedUnitPrice === null
  ) {
    return null;
  }

  const campaignOfferText = orderDiscountOfferText(
    campaignOffer,
    currencyCode,
    currencyDisplay,
  );
  const productOfferText = orderDiscountOfferText(
    productOffer,
    currencyCode,
    currencyDisplay,
  );
  const showCount =
    individuallyDiscountedQuantity !== null &&
    individuallyDiscountedQuantity > 0;

  return (
    <p className='mt-1 text-xs text-slate-500'>
      {t('ui.ec.orderOriginalUnitPrice')}{' '}
      {formatEcOrderAmount(originalUnitPrice, currencyCode, currencyDisplay)}
      {campaignOfferText
        ? ` · ${t('ui.ec.orderCampaignOffer')} ${campaignOfferText}`
        : ''}
      {productOfferText
        ? ` · ${t('ui.ec.orderProductOffer')} ${productOfferText}`
        : ''}
      {showCount
        ? ` · ${t('ui.ec.orderDiscountedUnitCount')} ${individuallyDiscountedQuantity}`
        : ''}
    </p>
  );
}

/** 注文確定時の税区分に対応する税額ラベル。全ての行が不課税なら不課税の文言 */
export function orderTaxLabel(
  order: EcOrderDetail,
  t: (key: string) => string,
): string {
  if (isEcFullyUntaxed(order.taxTreatment, order.items)) {
    return t('ui.ec.orderTaxOutsideScope');
  }

  return order.priceTaxMode === 'exclusive'
    ? t('ui.ec.orderTaxExclusive')
    : t('ui.ec.orderTaxInclusive');
}

/** 明細の税率。不課税の行は税率の代わりに不課税の文言 */
export function orderItemTaxRateText(
  order: EcOrderDetail,
  item: EcOrderItem,
  t: (key: string) => string,
): string | null {
  if (isEcUntaxedLine(order.taxTreatment, item.fulfillmentType)) {
    return t('ui.ec.orderTaxOutsideScope');
  }

  return item.taxRatePercent === null ? null : String(item.taxRatePercent);
}
