import { AdminFieldError, AdminInput, AdminLabel } from '@/components/admin/ui';
import { useAdminI18n } from '@/hooks/useAdminI18n';
import {
  TOP_ARTICLES_LIMIT_DEFAULT,
  TOP_ARTICLES_LIMIT_MAX,
  TOP_ARTICLES_LIMIT_MIN,
  normalizeTopArticlesLimit,
} from '@/lib/topArticlesLimit';
import type { PageFormSet, PageFormValues } from './pageFormTypes';

/** 記事一覧型の 1 ページあたり件数 */
export function ArticlesPerPageField({
  values,
  set,
  fieldErrors,
}: {
  values: PageFormValues;
  set: PageFormSet;
  fieldErrors: Record<string, string>;
}) {
  const { t } = useAdminI18n();

  return (
    <div className='space-y-2'>
      <AdminLabel htmlFor='page-articles-per-page'>
        {t('ui.pages.articlesPerPage')}
      </AdminLabel>
      <AdminInput
        id='page-articles-per-page'
        type='number'
        min={TOP_ARTICLES_LIMIT_MIN}
        max={TOP_ARTICLES_LIMIT_MAX}
        value={String(values.articlesPerPage)}
        className='w-full sm:max-w-xs'
        error={fieldErrors.articlesPerPage}
        onChange={(event) => {
          const raw = event.target.value.trim();
          if (raw === '') {
            set('articlesPerPage', TOP_ARTICLES_LIMIT_DEFAULT);

            return;
          }

          const parsed = Number.parseInt(raw, 10);
          if (Number.isNaN(parsed)) {
            return;
          }

          set('articlesPerPage', parsed);
        }}
        onBlur={() =>
          set(
            'articlesPerPage',
            normalizeTopArticlesLimit(values.articlesPerPage),
          )
        }
      />
      <p className='text-sm text-slate-500'>
        {t('ui.pages.articlesPerPageHint')}
      </p>
      <AdminFieldError message={fieldErrors.articlesPerPage} />
    </div>
  );
}
