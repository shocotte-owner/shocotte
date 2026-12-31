import { AdminListSearchInput } from '@/components/admin/AdminListSearchInput';
import { AdminListSortSelect } from '@/components/admin/AdminListSortSelect';
import { AdminLabel, AdminSelect } from '@/components/admin/ui';
import type { AdminTranslateFn } from '@/lib/adminI18nHelpers';
import type { AdminListSortProps } from '@/lib/listSort';
import {
  EC_ORDER_STATUSES,
  ecOrderStatusLabel,
} from '@/modules/ec/ecOrderStatus';

/** 注文一覧の検索・状態・ゲストのみ */
export function EcOrdersListFilters({
  q,
  status,
  guestOnly,
  onChange,
  listSort,
  t,
}: {
  q: string;
  status: string;
  guestOnly: boolean;
  onChange: (next: { q: string; status: string; guestOnly: boolean }) => void;
  listSort: AdminListSortProps;
  t: AdminTranslateFn;
}) {
  return (
    <div className='mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-[1fr_12rem_12rem_auto] lg:items-end'>
      <div>
        <AdminLabel htmlFor='ec-order-list-q'>
          {t('ui.lists.filterSearch')}
        </AdminLabel>
        <AdminListSearchInput
          id='ec-order-list-q'
          value={q}
          onValueChange={(nextQ) => onChange({ q: nextQ, status, guestOnly })}
          placeholder={t('ui.ec.ordersSearchPlaceholder')}
          className='mt-1'
        />
      </div>
      <div>
        <AdminLabel htmlFor='ec-order-list-status'>
          {t('ui.lists.filterStatus')}
        </AdminLabel>
        <AdminSelect
          id='ec-order-list-status'
          value={status}
          onChange={(e) => onChange({ q, status: e.target.value, guestOnly })}
          className='mt-1'
        >
          <option value=''>{t('ui.lists.filterStatusAll')}</option>
          {EC_ORDER_STATUSES.map((value) => (
            <option key={value} value={value}>
              {ecOrderStatusLabel(t, value)}
            </option>
          ))}
        </AdminSelect>
      </div>
      <AdminListSortSelect
        id='ec-order-list-sort'
        listSort={listSort}
        chronologicalSortKey='createdAt'
        defaultSortLabel=''
        showDefaultSortOption={false}
      />
      <label
        htmlFor='ec-order-list-guest-only'
        className='flex items-center gap-2 pb-2 text-sm text-slate-700'
      >
        <input
          id='ec-order-list-guest-only'
          type='checkbox'
          checked={guestOnly}
          onChange={(e) => onChange({ q, status, guestOnly: e.target.checked })}
          className='size-4 rounded border-slate-300 text-slate-900 focus:ring-slate-400'
        />
        {t('ui.ec.ordersFilterGuestOnly')}
      </label>
    </div>
  );
}
