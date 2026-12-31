import { AdminLink } from '@/components/admin/AdminLink';
import { AdminBadge, AdminPanel } from '@/components/admin/ui';
import type { AdminTranslateFn } from '@/lib/adminI18nHelpers';
import { EcOrderAdminNotePanel } from '@/modules/ec/EcOrderAdminNotePanel';
import { EcOrderBuyerNotePanel } from '@/modules/ec/EcOrderBuyerNotePanel';
import {
  EcOrderDetailRows,
  formatOrderDetailAmount,
  orderTaxLabel,
} from '@/modules/ec/EcOrderDetailFields';
import {
  EcOrderItemsPanel,
  EcOrderPaymentsPanel,
} from '@/modules/ec/EcOrderDetailLines';
import {
  ecOrderStatusDetailLabel,
  ecOrderStatusLabel,
} from '@/modules/ec/ecOrderStatus';
import type { EcOrderDetail } from '@/modules/ec/types';
import { useEcCurrencyDisplay } from '@/modules/ec/useEcCurrencyDisplay';

/** 購入者欄（会員は注文一覧を userId で絞る） */
function orderBuyerValue(order: EcOrderDetail, t: AdminTranslateFn) {
  if (order.userId === null) {
    return t('ui.ec.orderGuest');
  }

  return (
    <AdminLink
      href={`/admin/ec/orders?q=${order.userId}`}
      className='font-medium text-slate-900 hover:underline'
    >
      {t('ui.ec.orderMemberUserId', { id: order.userId })}
    </AdminLink>
  );
}

/** 状態・購入者・税表示 */
function OrderMetaPanel({
  order,
  formatDateTime,
  t,
}: {
  order: EcOrderDetail;
  formatDateTime: (iso: string) => string;
  t: AdminTranslateFn;
}) {
  return (
    <AdminPanel title={t('ui.ec.orderMeta')}>
      <div className='mt-3 flex flex-wrap items-center gap-2'>
        <AdminBadge>{ecOrderStatusLabel(t, order.status)}</AdminBadge>
        {order.statusDetail ? (
          <AdminBadge>
            {ecOrderStatusDetailLabel(t, order.statusDetail)}
          </AdminBadge>
        ) : null}
      </div>
      <div className='mt-3'>
        <EcOrderDetailRows
          rows={[
            {
              label: t('ui.ec.orderCreatedAt'),
              value: order.createdAt ? formatDateTime(order.createdAt) : null,
            },
            {
              label: t('ui.ec.orderBuyer'),
              value: orderBuyerValue(order, t),
            },
            {
              label: t('ui.ec.priceTaxMode'),
              value:
                order.priceTaxMode === 'inclusive'
                  ? t('ui.ec.priceTaxInclusive')
                  : t('ui.ec.priceTaxExclusive'),
            },
            { label: t('ui.ec.orderBuyerCountry'), value: order.buyerCountry },
          ]}
        />
      </div>
    </AdminPanel>
  );
}

/** 連絡先 */
function OrderContactPanel({
  order,
  t,
}: {
  order: EcOrderDetail;
  t: AdminTranslateFn;
}) {
  return (
    <AdminPanel title={t('ui.ec.orderContact')}>
      <div className='mt-3'>
        <EcOrderDetailRows
          rows={[
            { label: t('ui.ec.orderContactName'), value: order.contactName },
            { label: t('ui.ec.orderContactEmail'), value: order.contactEmail },
          ]}
        />
      </div>
    </AdminPanel>
  );
}

/** 送付先スナップショット */
function OrderShippingPanel({
  order,
  t,
}: {
  order: EcOrderDetail;
  t: AdminTranslateFn;
}) {
  const rows = [
    { label: t('ui.ec.orderPostalCode'), value: order.shippingPostalCode },
    { label: t('ui.ec.orderAddressLine1'), value: order.shippingAddressLine1 },
    { label: t('ui.ec.orderCountry'), value: order.shippingCountry },
    { label: t('ui.ec.orderZone'), value: order.shippingZoneName },
  ];
  const hasAny = rows.some(
    (row) => row.value !== null && row.value !== undefined && row.value !== '',
  );

  return (
    <AdminPanel title={t('ui.ec.orderShipping')}>
      <div className='mt-3'>
        {hasAny ? (
          <EcOrderDetailRows rows={rows} />
        ) : (
          <p className='text-sm text-slate-500'>
            {t('ui.ec.orderShippingEmpty')}
          </p>
        )}
      </div>
    </AdminPanel>
  );
}

/** 金額内訳 */
function OrderAmountsPanel({
  order,
  t,
}: {
  order: EcOrderDetail;
  t: AdminTranslateFn;
}) {
  const currencyDisplay = useEcCurrencyDisplay();

  return (
    <AdminPanel title={t('ui.ec.orderAmounts')}>
      <div className='mt-3'>
        <EcOrderDetailRows
          rows={[
            {
              label: t('ui.ec.orderSubtotal'),
              value: formatOrderDetailAmount(
                order,
                order.subtotalAmount,
                currencyDisplay,
              ),
            },
            {
              label: orderTaxLabel(order, t),
              value: formatOrderDetailAmount(
                order,
                order.taxAmount,
                currencyDisplay,
              ),
            },
            {
              label: t('ui.ec.orderShippingAmount'),
              value: formatOrderDetailAmount(
                order,
                order.shippingAmount,
                currencyDisplay,
              ),
            },
            {
              label: t('ui.ec.orderTotal'),
              value: formatOrderDetailAmount(
                order,
                order.totalAmount,
                currencyDisplay,
              ),
            },
          ]}
        />
      </div>
    </AdminPanel>
  );
}

/** 注文スナップショット（連絡先・送付先・金額・明細・決済・運用者備考） */
export function EcOrderDetailView({
  order,
  locale,
  formatDateTime,
  t,
  busy,
  onSaveAdminNote,
}: {
  order: EcOrderDetail;
  locale: string;
  formatDateTime: (iso: string) => string;
  t: AdminTranslateFn;
  busy: boolean;
  onSaveAdminNote: (note: string) => Promise<void>;
}) {
  return (
    <div className='space-y-4'>
      <OrderMetaPanel order={order} formatDateTime={formatDateTime} t={t} />
      <OrderContactPanel order={order} t={t} />
      <OrderShippingPanel order={order} t={t} />
      <OrderAmountsPanel order={order} t={t} />
      <EcOrderItemsPanel order={order} locale={locale} t={t} />
      <EcOrderPaymentsPanel
        order={order}
        formatDateTime={formatDateTime}
        t={t}
      />
      <EcOrderBuyerNotePanel buyerNote={order.buyerNote} t={t} />
      <EcOrderAdminNotePanel
        orderId={order.id}
        adminNote={order.adminNote}
        busy={busy}
        t={t}
        onSave={onSaveAdminNote}
      />
    </div>
  );
}
