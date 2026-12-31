import { AdminAlertBanner } from '@/components/admin/AdminAlertBanner';
import { AdminButton, AdminButtonLink } from '@/components/admin/ui';
import type { AdminTranslateFn } from '@/lib/adminI18nHelpers';
import type { EcProductOrderMode } from '@/modules/ec/useEcProductOrderMode';

/** 商品一覧ヘッダーの通常操作 */
export function EcProductPageActions({
  ordering,
  onEnter,
  t,
}: {
  ordering: boolean;
  onEnter: () => void;
  t: AdminTranslateFn;
}) {
  if (ordering) {
    return null;
  }

  return (
    <>
      <AdminButton
        variant='secondary'
        className='w-full sm:w-auto'
        onClick={onEnter}
      >
        {t('ui.ec.productOrderEdit')}
      </AdminButton>
      <AdminButtonLink
        href='/admin/ec/products/new'
        className='w-full sm:w-auto'
      >
        {t('ui.ec.productAdd')}
      </AdminButtonLink>
    </>
  );
}

/** 商品表示順の保存・破棄・終了操作 */
export function EcProductOrderToolbar({
  order,
  onSave,
  t,
}: {
  order: EcProductOrderMode;
  onSave: () => void;
  t: AdminTranslateFn;
}) {
  if (!order.ordering) {
    return null;
  }

  return (
    <>
      {order.dirty ? (
        <AdminAlertBanner
          tone='info'
          message={t('ui.ec.productOrderUnsaved')}
        />
      ) : null}
      <div className='mb-4 flex flex-wrap gap-2'>
        <AdminButton
          disabled={
            order.busy || order.loading || !order.dirty || order.total === 0
          }
          onClick={onSave}
        >
          {t('ui.common.save')}
        </AdminButton>
        <AdminButton
          variant='secondary'
          disabled={order.busy || order.loading || !order.dirty}
          onClick={order.discard}
        >
          {t('ui.ec.productOrderDiscard')}
        </AdminButton>
        <AdminButton
          variant='ghost'
          disabled={order.busy || order.loading || order.dirty}
          onClick={order.leave}
        >
          {t('ui.ec.productOrderNormal')}
        </AdminButton>
      </div>
    </>
  );
}
