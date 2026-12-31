import {
  formatEcCurrencyAmount,
  type EcCurrencyDisplay,
} from '@/lib/ecCurrency';
import type { PublicEcOrder } from '@/lib/ecOrder';
import { publicEcTaxRowLabel } from '@/lib/publicEcTaxDisplay';

/**
 * 注文金額を表示用に整形する
 *
 * @param amount 最小通貨単位
 * @param _locale
 * @param currencyCode 通貨
 * @param display
 */
export function formatPublicEcOrderAmount(
  amount: number,
  _locale: string,
  currencyCode: string,
  display: EcCurrencyDisplay = null,
): string {
  return formatEcCurrencyAmount(amount, currencyCode, display);
}

/**
 * 注文の合計表示
 *
 * @param order  注文
 * @param locale 表示 locale
 * @param t      翻訳
 * @param currencyDisplay
 */
export function EcOrderCompleteTotals({
  order,
  locale,
  t,
  currencyDisplay = null,
}: {
  order: PublicEcOrder;
  locale: string;
  t: (key: string) => string;
  currencyDisplay?: EcCurrencyDisplay;
}) {
  const subtotal = formatPublicEcOrderAmount(
    order.subtotalAmount,
    locale,
    order.currencyCode,
    currencyDisplay,
  );
  const tax = formatPublicEcOrderAmount(
    order.taxAmount,
    locale,
    order.currencyCode,
    currencyDisplay,
  );
  const shipping = formatPublicEcOrderAmount(
    order.shippingAmount,
    locale,
    order.currencyCode,
    currencyDisplay,
  );
  const total = formatPublicEcOrderAmount(
    order.totalAmount,
    locale,
    order.currencyCode,
    currencyDisplay,
  );

  return (
    <div className='space-y-2 border-t border-border pt-4 text-sm'>
      <p className='flex justify-between gap-4'>
        <span>{t('ui.ec.itemsSubtotal')}</span>
        <span>{subtotal}</span>
      </p>
      <p className='flex justify-between gap-4'>
        <span>
          {publicEcTaxRowLabel(
            order.priceTaxMode,
            order.taxTreatment,
            order.items,
            t,
          )}
        </span>
        <span>{tax}</span>
      </p>
      <p className='flex justify-between gap-4'>
        <span>{t('ui.ec.shipping')}</span>
        <span>{shipping}</span>
      </p>
      <p className='flex justify-between gap-4 text-base font-semibold'>
        <span>{t('ui.ec.grandTotal')}</span>
        <span>{total}</span>
      </p>
    </div>
  );
}
