import { AdminAlertBanner } from '@/components/admin/AdminAlertBanner';
import { AdminLink } from '@/components/admin/AdminLink';
import {
  AdminDesktopOnly,
  AdminEmpty,
  AdminIconActionLink,
  AdminListCard,
  AdminLoading,
  AdminMobileList,
  AdminTable,
  AdminTableBody,
  AdminTableHead,
  AdminTableTd,
  AdminTableTh,
} from '@/components/admin/ui';
import { useAdminI18n } from '@/hooks/useAdminI18n';
import {
  ecOrderStatusLabel,
  formatEcOrderAmount,
} from '@/modules/ec/ecOrderStatus';
import type { EcOrderSummary } from '@/modules/ec/types';
import type { DashboardRecentOrdersState } from '@/modules/ec/useDashboardRecentOrders';
import { useEcCurrencyDisplay } from '@/modules/ec/useEcCurrencyDisplay';

/** ダッシュボードの直近注文（権限があるときだけ親が載せる） */
export function DashboardRecentOrdersSection({
  state,
}: {
  state: DashboardRecentOrdersState;
}) {
  const { t, formatDateTime } = useAdminI18n();
  const currencyDisplay = useEcCurrencyDisplay();

  if (!state.enabled) {
    return null;
  }

  return (
    <div className='mt-6'>
      <h3 className='font-semibold'>{t('ui.dashboard.recentOrders')}</h3>
      {state.loading ? (
        <AdminLoading label={t('ui.common.loading')} />
      ) : state.error !== null ? (
        <div className='mt-4'>
          <AdminAlertBanner tone='error' message={state.error} />
        </div>
      ) : (
        <DashboardRecentOrdersList
          rows={state.rows}
          formatDateTime={formatDateTime}
          t={t}
          currencyDisplay={currencyDisplay}
        />
      )}
    </div>
  );
}

/** 直近注文の一覧本体 */
function DashboardRecentOrdersList({
  rows,
  formatDateTime,
  t,
  currencyDisplay,
}: {
  rows: EcOrderSummary[];
  formatDateTime: (iso: string) => string;
  t: ReturnType<typeof useAdminI18n>['t'];
  currencyDisplay: ReturnType<typeof useEcCurrencyDisplay>;
}) {
  if (rows.length === 0) {
    return (
      <div className='mt-4'>
        <AdminEmpty message={t('ui.dashboard.noRecentOrders')} />
      </div>
    );
  }

  return (
    <>
      <AdminMobileList>
        {rows.map((order) => (
          <AdminListCard
            key={order.id}
            title={
              <AdminLink
                href={`/admin/ec/orders/${order.id}`}
                className='text-base font-semibold text-slate-900 hover:underline'
              >
                {order.orderNumber}
              </AdminLink>
            }
            meta={`${ecOrderStatusLabel(t, order.status)} · ${formatEcOrderAmount(order.totalAmount, order.currencyCode, currencyDisplay)}`}
            subtitle={
              order.createdAt !== null
                ? formatDateTime(order.createdAt)
                : undefined
            }
          />
        ))}
      </AdminMobileList>

      <AdminDesktopOnly>
        <AdminTable className='mt-4'>
          <AdminTableHead>
            <tr>
              <AdminTableTh>{t('ui.ec.orderNumber')}</AdminTableTh>
              <AdminTableTh>{t('ui.ec.orderStatusHeading')}</AdminTableTh>
              <AdminTableTh>{t('ui.ec.orderTotal')}</AdminTableTh>
              <AdminTableTh>{t('ui.common.operation')}</AdminTableTh>
            </tr>
          </AdminTableHead>
          <AdminTableBody>
            {rows.map((order) => (
              <tr key={order.id}>
                <AdminTableTd>
                  <AdminLink
                    href={`/admin/ec/orders/${order.id}`}
                    className='font-medium text-slate-900 hover:underline'
                  >
                    {order.orderNumber}
                  </AdminLink>
                </AdminTableTd>
                <AdminTableTd>
                  {ecOrderStatusLabel(t, order.status)}
                </AdminTableTd>
                <AdminTableTd className='text-slate-500'>
                  {formatEcOrderAmount(
                    order.totalAmount,
                    order.currencyCode,
                    currencyDisplay,
                  )}
                </AdminTableTd>
                <AdminTableTd>
                  <AdminIconActionLink
                    action='edit'
                    href={`/admin/ec/orders/${order.id}`}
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
