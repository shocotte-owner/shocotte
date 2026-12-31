import { ArticlesPerPageField } from '@/components/admin/page-form/ArticlesPerPageField';
import {
  AdminFieldError,
  AdminLabel,
  AdminSelect,
} from '@/components/admin/ui';
import { useAdminI18n } from '@/hooks/useAdminI18n';
import { useContentEditLocale } from '@/hooks/useContentEditLocale';
import { isArticlesParentPage } from '@/lib/articlesListPage';
import {
  resolveTaxonomyName,
  type TaxonomyOption,
} from '@/lib/taxonomyTranslatable';
import type { PageFormSet, PageFormValues } from './pageFormTypes';

/** 記事一覧型（親／ハブ）の役割説明とハブ用絞り込み */
export function ArticlesListPageFields({
  values,
  set,
  categories,
  tags,
  fieldErrors,
}: {
  values: PageFormValues;
  set: PageFormSet;
  categories: TaxonomyOption[];
  tags: TaxonomyOption[];
  fieldErrors: Record<string, string>;
}) {
  const { t } = useAdminI18n();
  const { editLocale, primaryLocale } = useContentEditLocale();
  const isParent = isArticlesParentPage(values);

  return (
    <div className='space-y-3 rounded border border-slate-200 bg-slate-50 p-3 text-sm text-slate-700'>
      <p>
        {isParent
          ? t('ui.pages.articlesParentHint')
          : t('ui.pages.articlesHubHint')}
      </p>
      <ArticlesPerPageField
        values={values}
        set={set}
        fieldErrors={fieldErrors}
      />
      {!isParent && (
        <>
          <div>
            <AdminLabel htmlFor='page-filter-category'>
              {t('ui.forms.category')}
            </AdminLabel>
            <AdminSelect
              id='page-filter-category'
              value={values.filterCategoryId?.toString() ?? ''}
              onChange={(e) => {
                const raw = e.target.value;
                set('filterCategoryId', raw === '' ? null : Number(raw));
              }}
              className='mt-2'
              error={fieldErrors.filterCategoryId}
            >
              <option value=''>{t('ui.pages.filterNone')}</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {resolveTaxonomyName(c.nameMap, editLocale, primaryLocale)}
                </option>
              ))}
            </AdminSelect>
            <AdminFieldError message={fieldErrors.filterCategoryId} />
          </div>
          <div>
            <AdminLabel htmlFor='page-filter-tag'>
              {t('ui.forms.tag')}
            </AdminLabel>
            <AdminSelect
              id='page-filter-tag'
              value={values.filterTagId?.toString() ?? ''}
              onChange={(e) => {
                const raw = e.target.value;
                set('filterTagId', raw === '' ? null : Number(raw));
              }}
              className='mt-2'
              error={fieldErrors.filterTagId}
            >
              <option value=''>{t('ui.pages.filterNone')}</option>
              {tags.map((tag) => (
                <option key={tag.id} value={tag.id}>
                  {resolveTaxonomyName(tag.nameMap, editLocale, primaryLocale)}
                </option>
              ))}
            </AdminSelect>
            <AdminFieldError message={fieldErrors.filterTagId} />
          </div>
        </>
      )}
    </div>
  );
}
