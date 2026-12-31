import { AdminLink } from '@/components/admin/AdminLink';
import {
  AdminDesktopOnly,
  AdminListCard,
  AdminMobileList,
  AdminTable,
  AdminTableBody,
  AdminTableHead,
  AdminTableTd,
  AdminTableTh,
} from '@/components/admin/ui';
import type { AdminTranslateFn } from '@/lib/adminI18nHelpers';
import type { EcCurrencyDisplay } from '@/lib/ecCurrency';
import { EcOrderItemPriceSnapshot } from '@/modules/ec/EcOrderDetailFields';
import {
  ecPaymentMethodLabel,
  formatEcOrderAmount,
} from '@/modules/ec/ecOrderStatus';
import type { EcReportPaymentRow } from '@/modules/ec/types';
import { useEcCurrencyDisplay } from '@/modules/ec/useEcCurrencyDisplay';

/** 経理決済一覧（モバイルカード＋デスクトップ表） */
export function EcReportsPaymentsListView({
  rows,
  formatDateTime,
  t,
}: {
  rows: EcReportPaymentRow[];
  formatDateTime: (iso: string) => string;
  t: AdminTranslateFn;
}) {
  const currencyDisplay = useEcCurrencyDisplay();

  return (
    <>
      <AdminMobileList>
        {rows.map((payment) => (
          <AdminListCard
            key={payment.id}
            title={
              payment.orderNumber ? (
                <AdminLink
                  href={`/admin/ec/orders/${payment.orderId}`}
                  className='font-medium text-slate-900 hover:underline'
                >
                  {payment.orderNumber}
                </AdminLink>
              ) : (
                String(payment.orderId)
              )
            }
            subtitle={ecPaymentMethodLabel(t, payment.method)}
            meta={[
              payment.paidAt ? formatDateTime(payment.paidAt) : '',
              formatEcOrderAmount(
                payment.amount,
                payment.currencyCode,
                currencyDisplay,
              ),
            ]
              .filter(Boolean)
              .join(' · ')}
          />
        ))}
      </AdminMobileList>
      <AdminDesktopOnly>
        <AdminTable>
          <AdminTableHead>
            <tr>
              <AdminTableTh>{t('ui.ec.orderNumber')}</AdminTableTh>
              <AdminTableTh>{t('ui.ec.reportsCsvMethod')}</AdminTableTh>
              <AdminTableTh>{t('ui.ec.reportsCsvPaidAt')}</AdminTableTh>
              <AdminTableTh>{t('ui.ec.reportsCsvAmount')}</AdminTableTh>
            </tr>
          </AdminTableHead>
          <AdminTableBody>
            {rows.map((payment) => (
              <tr key={payment.id}>
                <AdminTableTd>
                  {payment.orderNumber ? (
                    <AdminLink
                      href={`/admin/ec/orders/${payment.orderId}`}
                      className='font-medium text-slate-900 hover:underline'
                    >
                      {payment.orderNumber}
                    </AdminLink>
                  ) : (
                    payment.orderId
                  )}
                </AdminTableTd>
                <AdminTableTd>
                  {ecPaymentMethodLabel(t, payment.method)}
                </AdminTableTd>
                <AdminTableTd>
                  {payment.paidAt ? formatDateTime(payment.paidAt) : '—'}
                </AdminTableTd>
                <AdminTableTd>
                  <EcReportPaymentAmount
                    payment={payment}
                    t={t}
                    currencyDisplay={currencyDisplay}
                  />
                </AdminTableTd>
              </tr>
            ))}
          </AdminTableBody>
        </AdminTable>
      </AdminDesktopOnly>
    </>
  );
}

/** 売上の確定額と、注文明細へ保存した内訳 */
function EcReportPaymentAmount({
  payment,
  t,
  currencyDisplay,
}: {
  payment: EcReportPaymentRow;
  t: AdminTranslateFn;
  currencyDisplay: EcCurrencyDisplay;
}) {
  return (
    <>
      {formatEcOrderAmount(
        payment.amount,
        payment.currencyCode,
        currencyDisplay,
      )}
      {(payment.items ?? []).map((item, index) => (
        <EcOrderItemPriceSnapshot
          key={`${payment.id}-${index}`}
          currencyCode={payment.currencyCode}
          originalUnitPrice={item.originalUnitPrice}
          campaignUnitPrice={item.campaignUnitPrice}
          discountedUnitPrice={item.discountedUnitPrice}
          individuallyDiscountedQuantity={item.individuallyDiscountedQuantity}
          campaignOffer={item.campaignOffer}
          productOffer={item.productOffer}
          t={t}
          currencyDisplay={currencyDisplay}
        />
      ))}
    </>
  );
}
