import { AdminSelect } from '@/components/admin/ui';
import { useAdminI18n } from '@/hooks/useAdminI18n';
import type { AdminTranslateFn } from '@/lib/adminI18nHelpers';
import type { AdminListPerPageOption } from '@/lib/adminListPerPageCookie';

/** 管理一覧の表示件数セレクト */
export function AdminListPerPageSelect({
  value,
  onChange,
  t,
  id = 'admin-list-per-page',
}: {
  value: AdminListPerPageOption;
  onChange: (perPage: AdminListPerPageOption) => void;
  t: AdminTranslateFn;
  id?: string;
}) {
  const { listPerPageAllowed } = useAdminI18n();

  return (
    <div className='flex items-center gap-2'>
      <label htmlFor={id} className='whitespace-nowrap text-sm text-slate-600'>
        {t('ui.pagination.perPage')}
      </label>
      <AdminSelect
        id={id}
        value={String(value)}
        onChange={(e) => onChange(Number(e.target.value))}
        className='h-8 w-auto py-0 text-sm'
      >
        {listPerPageAllowed.map((option) => (
          <option key={option} value={option}>
            {t('ui.pagination.perPageOption', { count: option })}
          </option>
        ))}
      </AdminSelect>
    </div>
  );
}
