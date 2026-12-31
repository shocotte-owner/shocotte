import type { AdminTranslateFn } from '@/lib/adminI18nHelpers';
import { isEcUntaxedLine } from '@/lib/ecBuyerCountryTax';
import type { EcCurrencyDisplay } from '@/lib/ecCurrency';
import {
  displayOrderItemName,
  EcOrderItemPriceSnapshot,
  formatOrderDetailAmount,
  orderTaxLabel,
} from '@/modules/ec/EcOrderDetailFields';
import {
  ecOrderStatusLabel,
  type EcOrderStatus,
} from '@/modules/ec/ecOrderStatus';
import { formatOrderDocumentPersonName } from '@/modules/ec/formatOrderDocumentPersonName';
import type { EcOrderDetail } from '@/modules/ec/types';
import { useEcCurrencyDisplay } from '@/modules/ec/useEcCurrencyDisplay';

/** 帳票種別 */
export type EcOrderDocumentKind = 'slip' | 'receipt';

/**
 * 帳票見出しの翻訳キー
 */
export function ecOrderDocumentHeadingKey(
  kind: EcOrderDocumentKind,
): 'ui.ec.orderDocumentSlipHeading' | 'ui.ec.orderDocumentReceiptHeading' {
  return kind === 'slip'
    ? 'ui.ec.orderDocumentSlipHeading'
    : 'ui.ec.orderDocumentReceiptHeading';
}

/**
 * 帳票ヘッダ（注文番号・状態・日時）
 */
function DocumentHeader({
  order,
  heading,
  formatDateTime,
  t,
}: {
  order: EcOrderDetail;
  heading: string;
  formatDateTime: (value: string) => string;
  t: AdminTranslateFn;
}) {
  return (
    <header className='border-b border-slate-200 pb-4'>
      <h1 className='text-2xl font-semibold'>{heading}</h1>
      <p className='mt-2 text-sm text-slate-600'>
        {t('ui.ec.orderNumber')}: {order.orderNumber}
      </p>
      <p className='text-sm text-slate-600'>
        {t('ui.ec.orderStatusHeading')}:{' '}
        {ecOrderStatusLabel(t, order.status as EcOrderStatus)}
      </p>
      {order.createdAt ? (
        <p className='text-sm text-slate-600'>
          {formatDateTime(order.createdAt)}
        </p>
      ) : null}
    </header>
  );
}

/**
 * 帳票の明細テーブル
 */
function DocumentItemsTable({
  order,
  locale,
  t,
  currencyDisplay,
}: {
  order: EcOrderDetail;
  locale: string;
  t: AdminTranslateFn;
  currencyDisplay: EcCurrencyDisplay;
}) {
  return (
    <section>
      <h2 className='mb-2 text-base font-medium'>{t('ui.ec.orderItems')}</h2>
      <table className='w-full border-collapse text-left text-sm'>
        <thead>
          <tr className='border-b border-slate-200'>
            <th className='py-2 pr-2 font-medium'>{t('ui.ec.orderItems')}</th>
            <th className='py-2 pr-2 font-medium'>
              {t('ui.ec.orderQuantity')}
            </th>
            <th className='py-2 font-medium'>{t('ui.ec.orderUnitPrice')}</th>
          </tr>
        </thead>
        <tbody>
          {order.items.map((item) => (
            <tr key={item.id} className='border-b border-slate-100'>
              <td className='py-2 pr-2 align-top'>
                {displayOrderItemName(item, locale)}
                {isEcUntaxedLine(order.taxTreatment, item.fulfillmentType) ? (
                  <span className='block text-xs text-slate-600'>
                    {t('ui.ec.orderTaxOutsideScope')}
                  </span>
                ) : null}
                <EcOrderItemPriceSnapshot
                  currencyCode={order.currencyCode}
                  originalUnitPrice={item.originalUnitPrice}
                  campaignUnitPrice={item.campaignUnitPrice}
                  discountedUnitPrice={item.discountedUnitPrice}
                  individuallyDiscountedQuantity={
                    item.individuallyDiscountedQuantity
                  }
                  campaignOffer={item.campaignOffer}
                  productOffer={item.productOffer}
                  t={t}
                  currencyDisplay={currencyDisplay}
                />
              </td>
              <td className='py-2 pr-2 align-top'>{item.quantity}</td>
              <td className='py-2 align-top'>
                {formatOrderDetailAmount(
                  order,
                  item.unitPrice,
                  currencyDisplay,
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

/**
 * 印刷用の注文帳票本文（画面・印刷共通）
 */
export function EcOrderDocumentPrintBody({
  order,
  kind,
  locale,
  formatDateTime,
  t,
}: {
  order: EcOrderDetail;
  kind: EcOrderDocumentKind;
  locale: string;
  formatDateTime: (value: string) => string;
  t: AdminTranslateFn;
}) {
  const currencyDisplay = useEcCurrencyDisplay();
  const heading = t(ecOrderDocumentHeadingKey(kind));
  const contactName =
    formatOrderDocumentPersonName(order.contactName, locale) ?? '—';
  const shippingBits = [
    order.shippingPostalCode,
    order.shippingCountry,
    order.shippingAddressLine1,
  ].filter((v) => v !== null && v !== '');

  return (
    <article className='mx-auto max-w-3xl space-y-6 bg-white p-6 text-slate-900 print:max-w-none print:p-0'>
      <DocumentHeader
        order={order}
        heading={heading}
        formatDateTime={formatDateTime}
        t={t}
      />
      <section className='space-y-1 text-sm'>
        <h2 className='text-base font-medium'>{t('ui.ec.orderContact')}</h2>
        <p>
          {t('ui.ec.orderContactName')}: {contactName}
        </p>
        <p>
          {t('ui.ec.orderContactEmail')}: {order.contactEmail}
        </p>
      </section>
      <section className='space-y-1 text-sm'>
        <h2 className='text-base font-medium'>{t('ui.ec.orderShipping')}</h2>
        {shippingBits.length > 0 ? (
          shippingBits.map((line) => <p key={line}>{line}</p>)
        ) : (
          <p>{t('ui.ec.orderShippingEmpty')}</p>
        )}
      </section>
      <DocumentItemsTable
        order={order}
        locale={locale}
        t={t}
        currencyDisplay={currencyDisplay}
      />
      <section className='space-y-1 text-sm'>
        <p>
          {t('ui.ec.orderSubtotal')}:{' '}
          {formatOrderDetailAmount(
            order,
            order.subtotalAmount,
            currencyDisplay,
          )}
        </p>
        <p>
          {orderTaxLabel(order, t)}:{' '}
          {formatOrderDetailAmount(order, order.taxAmount, currencyDisplay)}
        </p>
        <p>
          {t('ui.ec.orderShippingAmount')}:{' '}
          {formatOrderDetailAmount(
            order,
            order.shippingAmount,
            currencyDisplay,
          )}
        </p>
        <p className='text-base font-semibold'>
          {t('ui.ec.orderTotal')}:{' '}
          {formatOrderDetailAmount(order, order.totalAmount, currencyDisplay)}
        </p>
      </section>
    </article>
  );
}
