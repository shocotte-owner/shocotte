import { AdminActivityCauserSuggest } from '@/components/admin/AdminActivityCauserSuggest';
import { AdminListSearchInput } from '@/components/admin/AdminListSearchInput';
import { AdminListSortSelect } from '@/components/admin/AdminListSortSelect';
import { AdminLabel } from '@/components/admin/ui';
import { useAdminI18n } from '@/hooks/useAdminI18n';
import type { AdminListSortProps } from '@/lib/listSort';

/** 操作履歴一覧の絞込 */
export function AdminActivityListFilters({
  description,
  causer,
  onChange,
  listSort,
}: {
  description: string;
  causer: string;
  onChange: (next: { description: string; causer: string }) => void;
  listSort?: AdminListSortProps;
}) {
  const { t } = useAdminI18n();

  return (
    <div
      className={`mb-4 grid gap-3 sm:grid-cols-2 ${
        listSort ? 'lg:grid-cols-[1fr_16rem_12rem]' : 'lg:grid-cols-[1fr_16rem]'
      }`}
    >
      <div>
        <AdminLabel htmlFor='activity-list-description'>
          {t('ui.lists.filterDescription')}
        </AdminLabel>
        <AdminListSearchInput
          id='activity-list-description'
          value={description}
          onValueChange={(nextDescription) =>
            onChange({ description: nextDescription, causer })
          }
          placeholder={t('ui.lists.filterDescriptionPlaceholder')}
          className='mt-1'
        />
      </div>
      <div>
        <AdminLabel htmlFor='activity-list-causer'>
          {t('ui.lists.filterCauser')}
        </AdminLabel>
        <AdminActivityCauserSuggest
          id='activity-list-causer'
          causer={causer}
          onCauserChange={(nextCauser) =>
            onChange({ description, causer: nextCauser })
          }
          placeholder={t('ui.lists.filterCauserPlaceholder')}
        />
      </div>
      {listSort ? (
        <AdminListSortSelect
          id='activity-list-sort'
          listSort={listSort}
          chronologicalSortKey='createdAt'
          defaultSortLabel=''
          showDefaultSortOption={false}
        />
      ) : null}
    </div>
  );
}
