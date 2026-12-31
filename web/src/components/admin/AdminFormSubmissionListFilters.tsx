import { AdminListSortSelect } from '@/components/admin/AdminListSortSelect';
import { AdminLabel, AdminSelect } from '@/components/admin/ui';
import { useAdminI18n } from '@/hooks/useAdminI18n';
import { apiGet } from '@/lib/browserClient';
import type { AdminListSortProps } from '@/lib/listSort';
import { useEffect, useState } from 'react';

/** フォーム slug フィルタ候補 */
interface FormSlugOption {
  slug: string;
  title: string;
}

/** フォーム受信一覧の絞込 */
export function AdminFormSubmissionListFilters({
  formSlug,
  onChange,
  listSort,
}: {
  formSlug: string;
  onChange: (next: { formSlug: string }) => void;
  listSort?: AdminListSortProps;
}) {
  const { t } = useAdminI18n();
  const [formOptions, setFormOptions] = useState<FormSlugOption[]>([]);

  useEffect(() => {
    let cancelled = false;

    /** フォーム slug セレクト用の候補を取得する */
    async function loadFormSlugs() {
      try {
        const options = await apiGet<FormSlugOption[]>(
          '/admin/form-submissions/form-slugs',
        );
        if (!cancelled) {
          setFormOptions(options);
        }
      } catch {
        if (!cancelled) {
          setFormOptions([]);
        }
      }
    }

    void loadFormSlugs();

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div
      className={`mb-4 grid gap-3 ${
        listSort ? 'max-w-none sm:grid-cols-[1fr_12rem]' : 'max-w-md'
      }`}
    >
      <div>
        <AdminLabel htmlFor='form-submission-list-slug'>
          {t('ui.lists.filterForm')}
        </AdminLabel>
        <AdminSelect
          id='form-submission-list-slug'
          value={formSlug}
          onChange={(e) => onChange({ formSlug: e.target.value })}
          className='mt-1'
        >
          <option value=''>{t('ui.lists.filterFormAll')}</option>
          {formOptions.map((form) => (
            <option key={form.slug} value={form.slug}>
              {form.title}
            </option>
          ))}
        </AdminSelect>
      </div>
      {listSort ? (
        <AdminListSortSelect
          id='form-submission-list-sort'
          listSort={listSort}
          chronologicalSortKey='id'
          defaultSortLabel=''
          showDefaultSortOption={false}
        />
      ) : null}
    </div>
  );
}
