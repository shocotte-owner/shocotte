import { AdminListSearchInput } from '@/components/admin/AdminListSearchInput';
import { AdminListSortSelect } from '@/components/admin/AdminListSortSelect';
import { AdminLabel, AdminSelect } from '@/components/admin/ui';
import { useAdminI18n } from '@/hooks/useAdminI18n';
import { translateAdminEnum } from '@/lib/adminI18nHelpers';
import type { AdminListSortProps } from '@/lib/listSort';

/** 記事・固定ページ一覧の検索・ステータス絞込 */
export function AdminContentListFilters({
  q,
  status,
  onChange,
  disabled = false,
  listSort,
  defaultSortLabel,
  chronologicalSortKey = 'updatedAt',
  showDefaultSortOption = true,
}: {
  q: string;
  status: string;
  onChange: (next: { q: string; status: string }) => void;
  disabled?: boolean;
  listSort?: AdminListSortProps;
  defaultSortLabel?: string;
  chronologicalSortKey?: string;
  showDefaultSortOption?: boolean;
}) {
  const { t } = useAdminI18n();
  const defaultLabel = defaultSortLabel ?? t('ui.lists.sortDisplayOrder');

  return (
    <div
      className={`mb-4 grid gap-3 sm:grid-cols-2 ${
        listSort ? 'lg:grid-cols-[1fr_12rem_12rem]' : 'lg:grid-cols-[1fr_12rem]'
      }`}
    >
      <div>
        <AdminLabel htmlFor='content-list-q'>
          {t('ui.lists.filterSearch')}
        </AdminLabel>
        <AdminListSearchInput
          id='content-list-q'
          value={q}
          onValueChange={(nextQ) => onChange({ q: nextQ, status })}
          placeholder={t('ui.lists.filterSearchPlaceholder')}
          className='mt-1'
          disabled={disabled}
        />
      </div>
      <div>
        <AdminLabel htmlFor='content-list-status'>
          {t('ui.lists.filterStatus')}
        </AdminLabel>
        <AdminSelect
          id='content-list-status'
          value={status}
          onChange={(e) => onChange({ q, status: e.target.value })}
          className='mt-1'
          disabled={disabled}
        >
          <option value=''>{t('ui.lists.filterStatusAll')}</option>
          <option value='draft'>
            {translateAdminEnum(t, 'status', 'draft')}
          </option>
          <option value='published'>
            {translateAdminEnum(t, 'status', 'published')}
          </option>
        </AdminSelect>
      </div>
      {listSort ? (
        <AdminListSortSelect
          id='content-list-sort'
          listSort={listSort}
          chronologicalSortKey={chronologicalSortKey}
          defaultSortLabel={defaultLabel}
          showDefaultSortOption={showDefaultSortOption}
          disabled={disabled}
        />
      ) : null}
    </div>
  );
}
