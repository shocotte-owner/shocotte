import { AdminPanel } from '@/components/admin/ui';
import { SanitizedHtml } from '@/components/SanitizedHtml';
import type { AdminTranslateFn } from '@/lib/adminI18nHelpers';
import type { EcCurrencyDisplay } from '@/lib/ecCurrency';
import {
  displayOrderItemDigitalAccess,
  displayOrderItemFulfillmentLabel,
  displayOrderItemName,
  EcOrderDetailRows,
  formatOrderDetailAmount,
  orderDiscountOfferText,
  orderItemTaxRateText,
} from '@/modules/ec/EcOrderDetailFields';
import {
  ecPaymentMethodLabel,
  ecPaymentStatusLabel,
  formatEcOrderAmount,
} from '@/modules/ec/ecOrderStatus';
import type {
  EcOrderDetail,
  EcOrderItem,
  EcOrderPayment,
} from '@/modules/ec/types';
import { useEcCurrencyDisplay } from '@/modules/ec/useEcCurrencyDisplay';

/**
 * 確定時に保存したキャンペーン。無い注文は出さない
 */
function campaignOfferLabel(
  item: EcOrderItem,
  order: EcOrderDetail,
  display: EcCurrencyDisplay,
): string | null {
  return orderDiscountOfferText(
    item.campaignOffer,
    order.currencyCode,
    display,
  );
}

/**
 * 確定時に保存した商品別割引。無い注文は出さない
 */
function productOfferLabel(
  item: EcOrderItem,
  order: EcOrderDetail,
  display: EcCurrencyDisplay,
): string | null {
  return orderDiscountOfferText(item.productOffer, order.currencyCode, display);
}

/**
 * 内訳が無い古い注文は空欄にして、行ごと隠す
 */
function snapshotAmount(
  order: EcOrderDetail,
  value: number | null,
  display: EcCurrencyDisplay,
): string | null {
  return value === null ? null : formatOrderDetailAmount(order, value, display);
}

/** 注文明細 1 行 */
function OrderItemCard({
  item,
  order,
  locale,
  t,
}: {
  item: EcOrderItem;
  order: EcOrderDetail;
  locale: string;
  t: AdminTranslateFn;
}) {
  const currencyDisplay = useEcCurrencyDisplay();
  const digitalAccessHtml = displayOrderItemDigitalAccess(item, locale);

  return (
    <li className='rounded border border-slate-200 p-3 text-sm'>
      <p className='font-medium text-slate-900'>
        {displayOrderItemName(item, locale)}
      </p>
      <p className='mt-1 text-xs text-slate-500'>
        {t('ui.common.slugWithValue', { slug: item.productSlug })}
      </p>
      <EcOrderDetailRows
        rows={[
          {
            label: t('ui.ec.orderFulfillmentType'),
            value: displayOrderItemFulfillmentLabel(item, t),
          },
          { label: t('ui.ec.orderQuantity'), value: String(item.quantity) },
          {
            label: t('ui.ec.orderOriginalUnitPrice'),
            value: snapshotAmount(
              order,
              item.originalUnitPrice,
              currencyDisplay,
            ),
          },
          {
            label: t('ui.ec.orderCampaignOffer'),
            value: campaignOfferLabel(item, order, currencyDisplay),
          },
          {
            label: t('ui.ec.orderProductOffer'),
            value: productOfferLabel(item, order, currencyDisplay),
          },
          {
            label: t('ui.ec.orderDiscountedUnitCount'),
            value:
              item.individuallyDiscountedQuantity !== null &&
              item.individuallyDiscountedQuantity > 0 &&
              item.individuallyDiscountedQuantity < item.quantity
                ? String(item.individuallyDiscountedQuantity)
                : null,
          },
          {
            label: t('ui.ec.orderUnitPrice'),
            value: formatOrderDetailAmount(
              order,
              item.unitPrice,
              currencyDisplay,
            ),
          },
          {
            label: t('ui.ec.orderLineSubtotal'),
            value: formatOrderDetailAmount(
              order,
              item.lineSubtotal,
              currencyDisplay,
            ),
          },
          { label: t('ui.ec.productTaxCategory'), value: item.taxCategoryName },
          {
            label: t('ui.ec.taxCategoryRate'),
            value: orderItemTaxRateText(order, item, t),
          },
          {
            label: t('ui.ec.orderDigitalAccessHtml'),
            value: digitalAccessHtml ? (
              <SanitizedHtml
                html={digitalAccessHtml}
                className='prose prose-sm max-w-none'
              />
            ) : null,
          },
        ]}
      />
    </li>
  );
}

/** 注文明細一覧 */
export function EcOrderItemsPanel({
  order,
  locale,
  t,
}: {
  order: EcOrderDetail;
  locale: string;
  t: AdminTranslateFn;
}) {
  return (
    <AdminPanel title={t('ui.ec.orderItems')}>
      {order.items.length === 0 ? (
        <p className='mt-3 text-sm text-slate-500'>
          {t('ui.ec.orderItemsEmpty')}
        </p>
      ) : (
        <ul className='mt-3 space-y-3'>
          {order.items.map((item) => (
            <OrderItemCard
              key={item.id}
              item={item}
              order={order}
              locale={locale}
              t={t}
            />
          ))}
        </ul>
      )}
    </AdminPanel>
  );
}

/** 決済記録 1 件 */
function OrderPaymentCard({
  payment,
  formatDateTime,
  t,
}: {
  payment: EcOrderPayment;
  formatDateTime: (iso: string) => string;
  t: AdminTranslateFn;
}) {
  const currencyDisplay = useEcCurrencyDisplay();

  return (
    <li className='rounded border border-slate-200 p-3 text-sm'>
      <EcOrderDetailRows
        rows={[
          {
            label: t('ui.ec.orderPaymentMethod'),
            value: ecPaymentMethodLabel(t, payment.method),
          },
          {
            label: t('ui.ec.orderPaymentStatus'),
            value: ecPaymentStatusLabel(t, payment.status),
          },
          {
            label: t('ui.ec.orderTotal'),
            value: formatEcOrderAmount(
              payment.amount,
              payment.currencyCode,
              currencyDisplay,
            ),
          },
          {
            label: t('ui.ec.orderPaidAt'),
            value: payment.paidAt ? formatDateTime(payment.paidAt) : null,
          },
          {
            label: t('ui.ec.orderPaymentReference'),
            value: payment.providerReference,
          },
        ]}
      />
    </li>
  );
}

/** 決済記録一覧 */
export function EcOrderPaymentsPanel({
  order,
  formatDateTime,
  t,
}: {
  order: EcOrderDetail;
  formatDateTime: (iso: string) => string;
  t: AdminTranslateFn;
}) {
  return (
    <AdminPanel title={t('ui.ec.orderPayments')}>
      {order.payments.length === 0 ? (
        <p className='mt-3 text-sm text-slate-500'>
          {t('ui.ec.orderPaymentsEmpty')}
        </p>
      ) : (
        <ul className='mt-3 space-y-3'>
          {order.payments.map((payment) => (
            <OrderPaymentCard
              key={payment.id}
              payment={payment}
              formatDateTime={formatDateTime}
              t={t}
            />
          ))}
        </ul>
      )}
    </AdminPanel>
  );
}
