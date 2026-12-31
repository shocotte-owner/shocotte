import { isEcUntaxedLine } from '@/lib/ecBuyerCountryTax';
import { fetchPublicEcCurrencyFormat } from '@/lib/ecCurrencyServer';
import type { PublicEcOrder } from '@/lib/ecOrder';
import { publicEcTaxRowLabel } from '@/lib/publicEcTaxDisplay';
import { formatPublicEcOrderAmount } from '@/modules/ec/EcOrderCompleteTotals';
import type { EcOrderDocumentKind } from '@/modules/ec/EcOrderDocumentPrintBody';
import {
  canIssueEcOrderReceipt,
  EC_ORDER_STATUSES,
  type EcOrderStatus,
} from '@/modules/ec/ecOrderStatus';
import { formatOrderDocumentPersonName } from '@/modules/ec/formatOrderDocumentPersonName';
import { PublicEcUntaxedLineNote } from '@/modules/ec/PublicEcUntaxedLineNote';

/**
 * 公開注文の状態キーとして扱う
 */
function asEcOrderStatus(status: string): EcOrderStatus | null {
  return (EC_ORDER_STATUSES as readonly string[]).includes(status)
    ? (status as EcOrderStatus)
    : null;
}

/**
 * 公開帳票で領収リンクを出すか
 */
export function canShowPublicOrderReceipt(status: string): boolean {
  const parsed = asEcOrderStatus(status);

  return parsed !== null && canIssueEcOrderReceipt(parsed);
}

/**
 * 帳票ヘッダ
 */
function PublicDocumentHeader({
  order,
  heading,
  status,
  t,
}: {
  order: PublicEcOrder;
  heading: string;
  status: EcOrderStatus | null;
  t: (key: string) => string;
}) {
  return (
    <header className='border-b border-border pb-4'>
      <h1 className='text-2xl font-semibold'>{heading}</h1>
      <p className='mt-2 text-sm text-muted'>
        {t('ui.ec.orderNumber')}: {order.orderNumber}
      </p>
      {status !== null ? (
        <p className='text-sm text-muted'>
          {t('ui.ec.orderDocumentStatus')}: {t(`ui.ec.orderStatus.${status}`)}
        </p>
      ) : null}
    </header>
  );
}

/**
 * 帳票明細表
 */
function PublicDocumentItemsTable({
  order,
  locale,
  t,
  currencyDisplay,
}: {
  order: PublicEcOrder;
  locale: string;
  t: (key: string) => string;
  currencyDisplay: 'symbol' | 'name' | null;
}) {
  return (
    <section>
      <h2 className='mb-2 text-base font-medium'>
        {t('ui.ec.orderItemsHeading')}
      </h2>
      <table className='w-full border-collapse text-left text-sm'>
        <thead>
          <tr className='border-b border-border'>
            <th className='py-2 pr-2 font-medium'>
              {t('ui.ec.orderItemsHeading')}
            </th>
            <th className='py-2 pr-2 font-medium'>{t('ui.ec.quantity')}</th>
            <th className='py-2 font-medium'>{t('ui.ec.unitPrice')}</th>
          </tr>
        </thead>
        <tbody>
          {order.items.map((item) => (
            <tr
              key={`${item.productSlug}-${item.productId ?? 'x'}`}
              className='border-b border-border/60'
            >
              <td className='py-2 pr-2 align-top'>
                {item.productName}
                <PublicEcUntaxedLineNote
                  untaxed={isEcUntaxedLine(
                    order.taxTreatment,
                    item.fulfillmentType,
                  )}
                  t={t}
                />
              </td>
              <td className='py-2 pr-2 align-top'>{item.quantity}</td>
              <td className='py-2 align-top'>
                {formatPublicEcOrderAmount(
                  item.unitPrice,
                  locale,
                  order.currencyCode,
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

/** 公開帳票の小計・税・送料・合計 */
function PublicDocumentTotals({
  order,
  locale,
  t,
  currencyDisplay,
}: {
  order: PublicEcOrder;
  locale: string;
  t: (key: string) => string;
  currencyDisplay: 'symbol' | 'name' | null;
}) {
  /** この注文の通貨コードと現在の表示で金額を出す */
  const amount = (value: number) =>
    formatPublicEcOrderAmount(
      value,
      locale,
      order.currencyCode,
      currencyDisplay,
    );

  return (
    <section className='space-y-1 text-sm'>
      <p>
        {t('ui.ec.itemsSubtotal')}: {amount(order.subtotalAmount)}
      </p>
      <p>
        {publicEcTaxRowLabel(
          order.priceTaxMode,
          order.taxTreatment,
          order.items,
          t,
        )}
        : {amount(order.taxAmount)}
      </p>
      <p>
        {t('ui.ec.shipping')}: {amount(order.shippingAmount)}
      </p>
      <p className='text-base font-semibold'>
        {t('ui.ec.grandTotal')}: {amount(order.totalAmount)}
      </p>
    </section>
  );
}

/**
 * 公開通常帳票の本文（画面・印刷共通）
 */
export async function PublicEcOrderDocumentPrintBody({
  order,
  kind,
  locale,
  t,
}: {
  order: PublicEcOrder;
  kind: EcOrderDocumentKind;
  locale: string;
  t: (key: string) => string;
}) {
  const money = await fetchPublicEcCurrencyFormat();
  const currencyDisplay = money.currencyDisplay;
  const heading =
    kind === 'slip'
      ? t('ui.ec.orderDocumentSlipHeading')
      : t('ui.ec.orderDocumentReceiptHeading');
  const contactName =
    formatOrderDocumentPersonName(order.contactName, locale) ?? '—';
  const status = asEcOrderStatus(order.status);
  const shippingBits = [
    order.shippingPostalCode,
    order.shippingCountry,
    order.shippingAddressLine1,
  ].filter((v) => v !== null && v !== '');

  return (
    <article className='mx-auto max-w-3xl space-y-6 bg-white p-6 text-foreground print:max-w-none print:p-0'>
      <PublicDocumentHeader
        order={order}
        heading={heading}
        status={status}
        t={t}
      />
      <section className='space-y-1 text-sm'>
        <h2 className='text-base font-medium'>
          {t('ui.ec.orderDocumentContact')}
        </h2>
        <p>
          {t('ui.ec.checkoutContactName')}: {contactName}
        </p>
        <p>
          {t('ui.ec.checkoutContactEmail')}: {order.contactEmail}
        </p>
      </section>
      <section className='space-y-1 text-sm'>
        <h2 className='text-base font-medium'>
          {t('ui.ec.orderDocumentShipping')}
        </h2>
        {shippingBits.length > 0 ? (
          shippingBits.map((line) => <p key={line}>{line}</p>)
        ) : (
          <p>{t('ui.ec.orderDocumentShippingEmpty')}</p>
        )}
      </section>
      <PublicDocumentItemsTable
        order={order}
        locale={locale}
        t={t}
        currencyDisplay={currencyDisplay}
      />
      <PublicDocumentTotals
        order={order}
        locale={locale}
        t={t}
        currencyDisplay={currencyDisplay}
      />
    </article>
  );
}
