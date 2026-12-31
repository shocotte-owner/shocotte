import { AdminButton, AdminButtonLink } from '@/components/admin/ui';
import type { AdminTranslateFn } from '@/lib/adminI18nHelpers';
import {
  canCancelEcOrderByAdmin,
  canIssueEcOrderReceipt,
  ecOrderTransitionLabel,
  nextEcOrderStatuses,
  type EcOrderStatus,
} from '@/modules/ec/ecOrderStatus';
import type { EcOrderDetail } from '@/modules/ec/types';

/**
 * 注文詳細ヘッダの操作ボタン
 */
export function EcOrderDetailActions({
  order,
  busy,
  t,
  backHref,
  onTransition,
  onCancel,
}: {
  order: EcOrderDetail;
  busy: boolean;
  t: AdminTranslateFn;
  /** 一覧へ戻る（from 付き可） */
  backHref: string;
  onTransition: (target: EcOrderStatus) => void;
  onCancel: () => void;
}) {
  const nextStatuses = nextEcOrderStatuses(order.status);
  const showCancel = canCancelEcOrderByAdmin(order.status);
  const showReceipt = canIssueEcOrderReceipt(order.status);
  const memberOrdersHref =
    order.userId !== null ? `/admin/ec/orders?q=${order.userId}` : null;

  return (
    <>
      <AdminButtonLink
        href={backHref}
        variant='secondary'
        className='w-full sm:w-auto'
      >
        {t('ui.common.back')}
      </AdminButtonLink>
      {memberOrdersHref !== null ? (
        <AdminButtonLink
          href={memberOrdersHref}
          variant='secondary'
          className='w-full sm:w-auto'
        >
          {t('ui.ec.memberOrdersView')}
        </AdminButtonLink>
      ) : null}
      <AdminButtonLink
        href={`/admin/ec/orders/${order.id}/documents/slip`}
        variant='secondary'
        className='w-full sm:w-auto'
      >
        {t('ui.ec.orderDocumentSlip')}
      </AdminButtonLink>
      {showReceipt ? (
        <AdminButtonLink
          href={`/admin/ec/orders/${order.id}/documents/receipt`}
          variant='secondary'
          className='w-full sm:w-auto'
        >
          {t('ui.ec.orderDocumentReceipt')}
        </AdminButtonLink>
      ) : null}
      {nextStatuses.map((target) => (
        <AdminButton
          key={target}
          className='w-full sm:w-auto'
          disabled={busy}
          onClick={() => onTransition(target)}
        >
          {ecOrderTransitionLabel(t, target)}
        </AdminButton>
      ))}
      {showCancel ? (
        <AdminButton
          variant='danger'
          className='w-full sm:w-auto'
          disabled={busy}
          onClick={onCancel}
        >
          {t('ui.ec.orderCancel')}
        </AdminButton>
      ) : null}
    </>
  );
}
