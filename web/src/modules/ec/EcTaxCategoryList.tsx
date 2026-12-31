import { AdminButton, AdminEmpty } from '@/components/admin/ui';
import type { EcTaxCategory } from '@/modules/ec/types';

/** 税区分一覧 */
export function EcTaxCategoryList({
  items,
  busy,
  onRemove,
  t,
}: {
  items: EcTaxCategory[];
  busy: boolean;
  onRemove: (id: number) => void;
  t: (key: string) => string;
}) {
  if (items.length === 0) {
    return <AdminEmpty message={t('ui.common.none')} />;
  }

  return (
    <ul className='mb-4 space-y-2'>
      {items.map((item) => (
        <li
          key={item.id}
          className='flex flex-col gap-2 rounded border border-zinc-200 p-3 sm:flex-row sm:items-center sm:justify-between'
        >
          <div className='text-sm text-zinc-800'>
            <span className='font-medium'>{item.name}</span>
            <span className='ml-2 text-zinc-500'>{item.ratePercent}%</span>
          </div>
          <AdminButton
            type='button'
            variant='danger'
            disabled={busy}
            className='w-full sm:w-auto'
            onClick={() => onRemove(item.id)}
          >
            {t('ui.common.delete')}
          </AdminButton>
        </li>
      ))}
    </ul>
  );
}
