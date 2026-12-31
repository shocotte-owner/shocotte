import { AdminListSearchInput } from '@/components/admin/AdminListSearchInput';
import { AdminLabel, AdminSelect } from '@/components/admin/ui';
import { useAdminI18n } from '@/hooks/useAdminI18n';

const SORT_OPTIONS = [
  { value: 'createdAt-desc', sort: 'createdAt', dir: 'desc' },
  { value: 'createdAt-asc', sort: 'createdAt', dir: 'asc' },
  { value: 'originalName-asc', sort: 'originalName', dir: 'asc' },
  { value: 'originalName-desc', sort: 'originalName', dir: 'desc' },
  { value: 'size-desc', sort: 'size', dir: 'desc' },
  { value: 'size-asc', sort: 'size', dir: 'asc' },
] as const;

/** メディア一覧の検索・MIME 絞込・ソート */
export function AdminMediaListFilters({
  q,
  mime,
  sort,
  dir,
  onChange,
}: {
  q: string;
  mime: string;
  sort: string;
  dir: string;
  onChange: (next: {
    q: string;
    mime: string;
    sort: string;
    dir: string;
  }) => void;
}) {
  const { t } = useAdminI18n();
  const sortValue =
    SORT_OPTIONS.find((option) => option.sort === sort && option.dir === dir)
      ?.value ?? 'createdAt-desc';

  return (
    <div className='mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3'>
      <div>
        <AdminLabel htmlFor='media-list-q'>
          {t('ui.lists.filterSearch')}
        </AdminLabel>
        <AdminListSearchInput
          id='media-list-q'
          value={q}
          onValueChange={(nextQ) => onChange({ q: nextQ, mime, sort, dir })}
          placeholder={t('ui.lists.filterSearchPlaceholderMedia')}
          className='mt-1'
        />
      </div>
      <div>
        <AdminLabel htmlFor='media-list-mime'>
          {t('ui.lists.filterMime')}
        </AdminLabel>
        <AdminSelect
          id='media-list-mime'
          value={mime}
          onChange={(e) => onChange({ q, mime: e.target.value, sort, dir })}
          className='mt-1'
        >
          <option value=''>{t('ui.lists.filterMimeAll')}</option>
          <option value='image/'>{t('ui.lists.filterMimeImage')}</option>
          <option value='video/'>{t('ui.lists.filterMimeVideo')}</option>
          <option value='audio/'>{t('ui.lists.filterMimeAudio')}</option>
          <option value='application/'>
            {t('ui.lists.filterMimeApplication')}
          </option>
        </AdminSelect>
      </div>
      <div>
        <AdminLabel htmlFor='media-list-sort'>
          {t('ui.lists.filterSort')}
        </AdminLabel>
        <AdminSelect
          id='media-list-sort'
          value={sortValue}
          onChange={(e) => {
            const selected = SORT_OPTIONS.find(
              (option) => option.value === e.target.value,
            );

            if (!selected) {
              return;
            }

            onChange({
              q,
              mime,
              sort: selected.sort,
              dir: selected.dir,
            });
          }}
          className='mt-1'
        >
          <option value='createdAt-desc'>{t('ui.lists.sortNewest')}</option>
          <option value='createdAt-asc'>{t('ui.lists.sortOldest')}</option>
          <option value='originalName-asc'>{t('ui.lists.sortNameAsc')}</option>
          <option value='originalName-desc'>
            {t('ui.lists.sortNameDesc')}
          </option>
          <option value='size-desc'>{t('ui.lists.sortSizeLarge')}</option>
          <option value='size-asc'>{t('ui.lists.sortSizeSmall')}</option>
        </AdminSelect>
      </div>
    </div>
  );
}
