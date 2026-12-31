import { AdminListSearchInput } from '@/components/admin/AdminListSearchInput';
import { AdminListSortSelect } from '@/components/admin/AdminListSortSelect';
import { AdminLabel } from '@/components/admin/ui';
import { useAdminI18n } from '@/hooks/useAdminI18n';
import type { AdminListSortProps } from '@/lib/listSort';

/** ユーザー一覧の検索 */
export function AdminUserListFilters({
  q,
  onChange,
  listSort,
}: {
  q: string;
  onChange: (next: { q: string }) => void;
  listSort?: AdminListSortProps;
}) {
  const { t } = useAdminI18n();

  return (
    <div
      className={`mb-4 grid min-w-0 flex-1 gap-3 ${
        listSort ? 'sm:grid-cols-[1fr_12rem]' : ''
      }`}
    >
      <div>
        <AdminLabel htmlFor='user-list-q'>
          {t('ui.lists.filterSearch')}
        </AdminLabel>
        <AdminListSearchInput
          id='user-list-q'
          value={q}
          onValueChange={(nextQ) => onChange({ q: nextQ })}
          placeholder={t('ui.lists.filterSearchPlaceholderUsers')}
          className='mt-1'
        />
      </div>
      {listSort ? (
        <AdminListSortSelect
          id='user-list-sort'
          listSort={listSort}
          chronologicalSortKey='id'
          defaultSortLabel=''
          showDefaultSortOption={false}
        />
      ) : null}
    </div>
  );
}
