import { AdminButton } from '@/components/admin/ui';
import type { AdminTranslateFn } from '@/lib/adminI18nHelpers';
import type { AdminOrderMove } from '@/lib/adminOrder';

/** 表示順編集中だけ既存行へ渡す操作 */
export type AdminOrderControls = {
  busy: boolean;
  total: number;
  indexOf: (id: number) => number;
  move: (id: number, direction: AdminOrderMove) => void;
};

/** 管理一覧行の表示順操作 */
export function AdminOrderRowActions({
  id,
  order,
  t,
}: {
  id: number;
  order: AdminOrderControls;
  t: AdminTranslateFn;
}) {
  const index = order.indexOf(id);

  return (
    <div className='flex flex-wrap items-center gap-2'>
      <AdminButton
        variant='ghost'
        disabled={order.busy || index <= 0}
        onClick={() => order.move(id, 'first')}
      >
        {t('ui.common.moveFirst')}
      </AdminButton>
      <AdminButton
        variant='ghost'
        disabled={order.busy || index <= 0}
        onClick={() => order.move(id, 'up')}
      >
        {t('ui.common.moveUp')}
      </AdminButton>
      <AdminButton
        variant='ghost'
        disabled={order.busy || index >= order.total - 1}
        onClick={() => order.move(id, 'down')}
      >
        {t('ui.common.moveDown')}
      </AdminButton>
      <AdminButton
        variant='ghost'
        disabled={order.busy || index >= order.total - 1}
        onClick={() => order.move(id, 'last')}
      >
        {t('ui.common.moveLast')}
      </AdminButton>
    </div>
  );
}
