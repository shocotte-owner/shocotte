'use client';

import { AdminAlertBanner } from '@/components/admin/AdminAlertBanner';
import {
  AdminButtonLink,
  AdminLoading,
  AdminPageSection,
} from '@/components/admin/ui';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { useAdminListBackHref } from '@/hooks/useAdminListBackHref';
import { EcOrderDetailActions } from '@/modules/ec/EcOrderDetailActions';
import { EcOrderDetailView } from '@/modules/ec/EcOrderDetailView';
import { ecOrderStatusLabel } from '@/modules/ec/ecOrderStatus';
import { EcSubNavFrame } from '@/modules/ec/EcSubNavFrame';
import { useEcOrderDetailPage } from '@/modules/ec/useEcOrderDetailPage';

/** 注文詳細（スナップショット＋順送り遷移＋管理キャンセル＋運用者備考） */
export function EcOrderDetailPageClient({ orderId }: { orderId: number }) {
  const page = useEcOrderDetailPage(orderId);
  const backHref = useAdminListBackHref('/admin/ec/orders');

  if (page.loadError) {
    return (
      <EcSubNavFrame>
        <AdminAlertBanner tone='error' message={page.loadError} />
        <AdminButtonLink
          href={backHref}
          variant='secondary'
          className='mt-4 w-full sm:w-auto'
        >
          {page.t('ui.common.back')}
        </AdminButtonLink>
      </EcSubNavFrame>
    );
  }

  if (page.loading || page.order === null) {
    return (
      <EcSubNavFrame>
        <AdminLoading label={page.t('ui.common.loading')} />
      </EcSubNavFrame>
    );
  }

  return (
    <EcSubNavFrame>
      <EcOrderDetailBody page={page} backHref={backHref} />
    </EcSubNavFrame>
  );
}

/** 注文詳細本体 */
function EcOrderDetailBody({
  page,
  backHref,
}: {
  page: ReturnType<typeof useEcOrderDetailPage>;
  backHref: string;
}) {
  const {
    t,
    locale,
    formatDateTime,
    order,
    banner,
    busy,
    pendingTarget,
    setPendingTarget,
    confirmTransition,
    pendingCancel,
    setPendingCancel,
    confirmCancel,
    saveAdminNote,
  } = page;
  if (order === null) {
    return null;
  }

  return (
    <AdminPageSection
      title={order.orderNumber}
      description={t('ui.pageMeta.ecOrdersDetail.description')}
      actions={
        <EcOrderDetailActions
          order={order}
          busy={busy}
          t={t}
          backHref={backHref}
          onTransition={setPendingTarget}
          onCancel={() => setPendingCancel(true)}
        />
      }
    >
      {banner ? <AdminAlertBanner tone='error' message={banner} /> : null}
      <EcOrderDetailView
        order={order}
        locale={locale}
        formatDateTime={formatDateTime}
        t={t}
        busy={busy}
        onSaveAdminNote={saveAdminNote}
      />
      <ConfirmDialog
        open={pendingTarget !== null}
        title={t('ui.ec.orderTransitionTitle')}
        message={
          pendingTarget
            ? t('ui.ec.orderTransitionMessage', {
                status: ecOrderStatusLabel(t, pendingTarget),
              })
            : ''
        }
        confirmLabel={t('ui.ec.orderTransitionConfirm')}
        cancelLabel={t('ui.confirm.cancel')}
        busyLabel={t('ui.confirm.processing')}
        tone='primary'
        busy={busy}
        onConfirm={() => void confirmTransition()}
        onCancel={() => setPendingTarget(null)}
      />
      <ConfirmDialog
        open={pendingCancel}
        title={t('ui.ec.orderCancelTitle')}
        message={t('ui.ec.orderCancelMessage')}
        confirmLabel={t('ui.ec.orderCancelConfirm')}
        cancelLabel={t('ui.confirm.cancel')}
        busyLabel={t('ui.confirm.processing')}
        tone='danger'
        busy={busy}
        onConfirm={() => void confirmCancel()}
        onCancel={() => setPendingCancel(false)}
      />
    </AdminPageSection>
  );
}
