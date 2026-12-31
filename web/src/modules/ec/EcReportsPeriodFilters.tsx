import { AdminDatePicker } from '@/components/admin/AdminDatePicker';
import { AdminListSortSelect } from '@/components/admin/AdminListSortSelect';
import { AdminButton, AdminLabel } from '@/components/admin/ui';
import type { AdminTranslateFn } from '@/lib/adminI18nHelpers';
import type { AdminListSortProps } from '@/lib/listSort';

/** 経理帳票の期間フィルタ */
export function EcReportsPeriodFilters({
  from,
  to,
  onFromChange,
  onToChange,
  onApply,
  listSort,
  t,
}: {
  from: string;
  to: string;
  onFromChange: (value: string) => void;
  onToChange: (value: string) => void;
  onApply: () => void;
  listSort: AdminListSortProps;
  t: AdminTranslateFn;
}) {
  return (
    <div className='mb-4 grid gap-3 print:hidden sm:grid-cols-2 lg:grid-cols-[1fr_1fr_12rem_auto] lg:items-end'>
      <div>
        <AdminLabel htmlFor='ec-reports-from'>
          {t('ui.ec.reportsPeriodFrom')}
        </AdminLabel>
        <AdminDatePicker
          id='ec-reports-from'
          value={from}
          onChange={onFromChange}
          maxDate={to || undefined}
          className='mt-1'
        />
      </div>
      <div>
        <AdminLabel htmlFor='ec-reports-to'>
          {t('ui.ec.reportsPeriodTo')}
        </AdminLabel>
        <AdminDatePicker
          id='ec-reports-to'
          value={to}
          onChange={onToChange}
          minDate={from || undefined}
          className='mt-1'
        />
      </div>
      <AdminListSortSelect
        id='ec-reports-payments-sort'
        listSort={listSort}
        chronologicalSortKey='id'
        defaultSortLabel=''
        showDefaultSortOption={false}
      />
      <AdminButton type='button' onClick={onApply} className='w-full sm:w-auto'>
        {t('ui.ec.reportsApply')}
      </AdminButton>
    </div>
  );
}
