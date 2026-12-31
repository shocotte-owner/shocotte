import { AdminLink } from '@/components/admin/AdminLink';
import {
  AdminBadge,
  AdminDesktopOnly,
  AdminIconActionLink,
  AdminListCard,
  AdminMobileList,
  AdminTable,
  AdminTableBody,
  AdminTableHead,
  AdminTableTd,
  AdminTableTh,
} from '@/components/admin/ui';
import type { AdminTranslateFn } from '@/lib/adminI18nHelpers';
import { adminDetailHrefWithListBack } from '@/lib/adminListBackNav';
import type { EcCurrencyDisplay } from '@/lib/ecCurrency';
import {
  ecOrderStatusLabel,
  formatEcOrderAmount,
} from '@/modules/ec/ecOrderStatus';
import type { EcOrderSummary } from '@/modules/ec/types';
import { useEcCurrencyDisplay } from '@/modules/ec/useEcCurrencyDisplay';

/** 会員 ID 表示（ゲストは —） */
function orderMemberIdLabel(order: EcOrderSummary): string {
  return order.userId === null ? '—' : String(order.userId);
}

/** 会員名表示（ゲストは —） */
function orderMemberNameLabel(order: EcOrderSummary): string {
  return order.userName ?? '—';
}

/** 注文一覧（モバイルカード＋デスクトップ表） */
export function EcOrdersListView({
  rows,
  listHref,
  formatDateTime,
  t,
}: {
  rows: EcOrderSummary[];
  listHref: string;
  formatDateTime: (iso: string) => string;
  t: AdminTranslateFn;
}) {
  const currencyDisplay = useEcCurrencyDisplay();

  return (
    <>
      <EcOrdersMobileCards
        rows={rows}
        listHref={listHref}
        formatDateTime={formatDateTime}
        t={t}
        currencyDisplay={currencyDisplay}
      />
      <EcOrdersDesktopTable
        rows={rows}
        listHref={listHref}
        formatDateTime={formatDateTime}
        t={t}
        currencyDisplay={currencyDisplay}
      />
    </>
  );
}

/** モバイル向け注文カード */
function EcOrdersMobileCards({
  rows,
  listHref,
  formatDateTime,
  t,
  currencyDisplay,
}: {
  rows: EcOrderSummary[];
  listHref: string;
  formatDateTime: (iso: string) => string;
  t: AdminTranslateFn;
  currencyDisplay: EcCurrencyDisplay;
}) {
  return (
    <AdminMobileList>
      {rows.map((order) => {
        const detailHref = adminDetailHrefWithListBack(
          `/admin/ec/orders/${order.id}`,
          listHref,
        );

        return (
          <AdminListCard
            key={order.id}
            title={
              <AdminLink
                href={detailHref}
                className='font-medium text-slate-900 hover:underline'
              >
                {order.orderNumber}
              </AdminLink>
            }
            subtitle={order.contactEmail}
            badge={
              <AdminBadge>{ecOrderStatusLabel(t, order.status)}</AdminBadge>
            }
            meta={orderListMeta(order, formatDateTime, t, currencyDisplay)}
            actions={<AdminIconActionLink action='detail' href={detailHref} />}
          />
        );
      })}
    </AdminMobileList>
  );
}

/** デスクトップ向け注文表 */
function EcOrdersDesktopTable({
  rows,
  listHref,
  formatDateTime,
  t,
  currencyDisplay,
}: {
  rows: EcOrderSummary[];
  listHref: string;
  formatDateTime: (iso: string) => string;
  t: AdminTranslateFn;
  currencyDisplay: EcCurrencyDisplay;
}) {
  return (
    <AdminDesktopOnly>
      <AdminTable>
        <AdminTableHead>
          <tr>
            <AdminTableTh>{t('ui.ec.orderNumber')}</AdminTableTh>
            <AdminTableTh>{t('ui.ec.orderMemberUserIdColumn')}</AdminTableTh>
            <AdminTableTh>{t('ui.ec.orderMemberName')}</AdminTableTh>
            <AdminTableTh>{t('ui.ec.orderContactEmail')}</AdminTableTh>
            <AdminTableTh>{t('ui.ec.orderStatusHeading')}</AdminTableTh>
            <AdminTableTh>{t('ui.ec.orderTotal')}</AdminTableTh>
            <AdminTableTh>{t('ui.ec.orderCreatedAt')}</AdminTableTh>
            <AdminTableTh>{t('ui.common.actions')}</AdminTableTh>
          </tr>
        </AdminTableHead>
        <AdminTableBody>
          {rows.map((order) => {
            const detailHref = adminDetailHrefWithListBack(
              `/admin/ec/orders/${order.id}`,
              listHref,
            );

            return (
              <tr key={order.id}>
                <AdminTableTd>
                  <AdminLink
                    href={detailHref}
                    className='font-medium text-slate-900 hover:underline'
                  >
                    {order.orderNumber}
                  </AdminLink>
                </AdminTableTd>
                <AdminTableTd>{orderMemberIdLabel(order)}</AdminTableTd>
                <AdminTableTd>{orderMemberNameLabel(order)}</AdminTableTd>
                <AdminTableTd>{order.contactEmail}</AdminTableTd>
                <AdminTableTd>
                  <AdminBadge>{ecOrderStatusLabel(t, order.status)}</AdminBadge>
                </AdminTableTd>
                <AdminTableTd>
                  {formatEcOrderAmount(
                    order.totalAmount,
                    order.currencyCode,
                    currencyDisplay,
                  )}
                </AdminTableTd>
                <AdminTableTd>
                  {order.createdAt ? formatDateTime(order.createdAt) : '—'}
                </AdminTableTd>
                <AdminTableTd>
                  <AdminIconActionLink action='detail' href={detailHref} />
                </AdminTableTd>
              </tr>
            );
          })}
        </AdminTableBody>
      </AdminTable>
    </AdminDesktopOnly>
  );
}

/**
 * モバイルカードの補足行
 *
 * @param order          一覧行
 * @param formatDateTime 日時整形
 * @param t              管理翻訳
 * @param currencyDisplay 記号・名称。未設定は null
 */
function orderListMeta(
  order: EcOrderSummary,
  formatDateTime: (iso: string) => string,
  t: AdminTranslateFn,
  currencyDisplay: EcCurrencyDisplay,
): string {
  const total = formatEcOrderAmount(
    order.totalAmount,
    order.currencyCode,
    currencyDisplay,
  );
  const created = order.createdAt ? formatDateTime(order.createdAt) : '—';
  const member = `${orderMemberIdLabel(order)} / ${orderMemberNameLabel(order)}`;

  return `${t('ui.ec.orderMember')}: ${member} / ${t('ui.ec.orderTotal')}: ${total} / ${created}`;
}
