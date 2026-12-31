import { AdminLabel, AdminSelect } from '@/components/admin/ui';
import { useAdminI18n } from '@/hooks/useAdminI18n';
import type { AdminListSortProps } from '@/lib/listSort';

/** 並び順セレクトの現在値 */
function sortSelectValue(
  listSort: AdminListSortProps,
  chronologicalSortKey: string,
): string {
  if (listSort.sort === '') return 'default';
  if (listSort.sort === chronologicalSortKey) {
    return listSort.dir === 'asc' ? 'oldest' : 'newest';
  }

  return 'column';
}

/** 並び順セレクトの変更を sort/dir へ写す */
function applySortSelect(
  listSort: AdminListSortProps,
  selected: string,
  chronologicalSortKey: string,
): void {
  if (selected === 'default') {
    listSort.onSort({ sort: '', dir: 'desc' });
  } else if (selected === 'newest') {
    listSort.onSort({ sort: chronologicalSortKey, dir: 'desc' });
  } else if (selected === 'oldest') {
    listSort.onSort({ sort: chronologicalSortKey, dir: 'asc' });
  }
}

/** 管理一覧共通の既定順／新しい順／古い順セレクト */
export function AdminListSortSelect({
  listSort,
  chronologicalSortKey,
  defaultSortLabel,
  showDefaultSortOption = true,
  id = 'admin-list-sort',
  disabled = false,
}: {
  listSort: AdminListSortProps;
  chronologicalSortKey: string;
  defaultSortLabel: string;
  showDefaultSortOption?: boolean;
  id?: string;
  disabled?: boolean;
}) {
  const { t } = useAdminI18n();
  const value = sortSelectValue(listSort, chronologicalSortKey);

  return (
    <div>
      <AdminLabel htmlFor={id}>{t('ui.lists.filterSort')}</AdminLabel>
      <AdminSelect
        id={id}
        value={value}
        onChange={(e) =>
          applySortSelect(listSort, e.target.value, chronologicalSortKey)
        }
        className='mt-1'
        disabled={disabled}
      >
        {value === 'column' ? (
          <option value='column' disabled>
            {t('ui.lists.sortSelectedColumn')}
          </option>
        ) : null}
        {showDefaultSortOption ? (
          <option value='default'>{defaultSortLabel}</option>
        ) : null}
        <option value='newest'>{t('ui.lists.sortNewest')}</option>
        <option value='oldest'>{t('ui.lists.sortOldest')}</option>
      </AdminSelect>
    </div>
  );
}
