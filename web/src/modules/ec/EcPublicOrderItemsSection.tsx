import { isEcUntaxedLine } from '@/lib/ecBuyerCountryTax';
import { fetchPublicEcCurrencyFormat } from '@/lib/ecCurrencyServer';
import type { PublicEcOrder } from '@/lib/ecOrder';
import { publicEcLineAmount } from '@/lib/publicEcTaxDisplay';
import type { PublicTranslateFn } from '@/lib/publicI18nHelpers';
import {
  EcOrderCompleteTotals,
  formatPublicEcOrderAmount,
} from '@/modules/ec/EcOrderCompleteTotals';
import { EcOrderDigitalAccessSection } from '@/modules/ec/EcOrderDigitalAccessSection';
import { PublicEcUntaxedLineNote } from '@/modules/ec/PublicEcUntaxedLineNote';

/**
 * 公開注文の明細・合計・デジタル取得（完了／会員詳細で共有）
 *
 * @param order  注文
 * @param locale 表示 locale
 * @param t      翻訳
 */
export async function EcPublicOrderItemsSection({
  order,
  locale,
  t,
}: {
  order: PublicEcOrder;
  locale: string;
  t: PublicTranslateFn;
}) {
  const money = await fetchPublicEcCurrencyFormat();

  return (
    <>
      <section className='space-y-3'>
        <h2 className='text-lg font-semibold'>
          {t('ui.ec.orderItemsHeading')}
        </h2>
        <ul className='divide-y divide-border rounded border border-border'>
          {order.items.map((item) => (
            <li
              key={`${item.productSlug}-${item.productId ?? 'x'}`}
              className='flex flex-col gap-1 px-4 py-3 text-sm sm:flex-row sm:items-center sm:justify-between'
            >
              <div>
                <p className='font-medium'>{item.productName}</p>
                <p className='text-muted'>
                  {t('ui.ec.quantity')}: {item.quantity}
                </p>
                <PublicEcUntaxedLineNote
                  untaxed={isEcUntaxedLine(
                    order.taxTreatment,
                    item.fulfillmentType,
                  )}
                  t={t}
                />
              </div>
              <p className='font-medium sm:text-right'>
                {formatPublicEcOrderAmount(
                  publicEcLineAmount(
                    order.priceTaxMode,
                    item.lineSubtotal,
                    item.lineTaxAmount,
                  ),
                  locale,
                  order.currencyCode,
                  money.currencyDisplay,
                )}
              </p>
            </li>
          ))}
        </ul>
        <EcOrderCompleteTotals
          order={order}
          locale={locale}
          t={t}
          currencyDisplay={money.currencyDisplay}
        />
      </section>
      <EcOrderDigitalAccessSection items={order.items} t={t} />
    </>
  );
}
