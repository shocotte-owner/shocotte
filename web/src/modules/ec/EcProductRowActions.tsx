import {
  AdminOrderRowActions,
  type AdminOrderControls,
} from '@/components/admin/AdminOrderRowActions';
import {
  AdminIconActionButton,
  AdminIconActionLink,
} from '@/components/admin/ui';
import type { AdminTranslateFn } from '@/lib/adminI18nHelpers';
import type { EcProduct } from '@/modules/ec/types';

/** 商品行の通常操作／表示順操作 */
export function EcProductRowActions({
  product,
  editHref,
  busy,
  onDelete,
  order,
  t,
}: {
  product: EcProduct;
  editHref: string;
  busy: boolean;
  onDelete: (product: EcProduct) => void;
  order?: AdminOrderControls;
  t: AdminTranslateFn;
}) {
  if (!order) {
    return (
      <div className='flex flex-wrap items-center gap-2'>
        <AdminIconActionLink action='edit' href={editHref} />
        <AdminIconActionButton
          action='delete'
          disabled={busy}
          onClick={() => onDelete(product)}
        />
      </div>
    );
  }

  return <AdminOrderRowActions id={product.id} order={order} t={t} />;
}
