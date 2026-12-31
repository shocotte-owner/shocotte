import { RichTextEditor } from '@/components/admin/RichTextEditor';
import { AdminFieldError, AdminInput, AdminLabel } from '@/components/admin/ui';
import { useAdminI18n } from '@/hooks/useAdminI18n';
import { multilineFieldClass } from '@/lib/multilineFieldClass';
import type { TaxonomyOption } from '@/lib/taxonomyTranslatable';
import type { ArticleFormSet, ArticleFormValues } from './articleFormTypes';
import { TaxonomyMultiSelect } from './TaxonomyMultiSelect';

/** 記事本文のリッチテキスト入力 */
function ArticleBodyField({
  value,
  onChange,
  error,
}: {
  value: string;
  onChange: (html: string) => void;
  error?: string;
}) {
  const { t } = useAdminI18n();

  return (
    <div>
      <AdminLabel>{t('ui.common.body')}</AdminLabel>
      <div className='mt-2 rounded border border-slate-300 bg-white'>
        <RichTextEditor value={value} onChange={onChange} variant='embedded' />
      </div>
      <AdminFieldError message={error} />
    </div>
  );
}

/** 記事フォームのメイン入力欄 */
export function ArticleFormMainFields({
  values,
  set,
  categories,
  tags,
  fieldErrors,
}: {
  values: ArticleFormValues;
  set: ArticleFormSet;
  categories: TaxonomyOption[];
  tags: TaxonomyOption[];
  fieldErrors: Record<string, string>;
}) {
  const { t } = useAdminI18n();

  return (
    <div className='space-y-4'>
      <div>
        <AdminLabel htmlFor='article-title'>{t('ui.common.title')}</AdminLabel>
        <AdminInput
          id='article-title'
          value={values.title}
          onChange={(e) => set('title', e.target.value)}
          className='mt-2'
          required
          error={fieldErrors.title}
        />
        <AdminFieldError message={fieldErrors.title} />
      </div>
      <div>
        <AdminLabel htmlFor='article-slug'>{t('ui.common.slug')}</AdminLabel>
        <AdminInput
          id='article-slug'
          value={values.slug}
          onChange={(e) => set('slug', e.target.value)}
          className='mt-2'
          required
          error={fieldErrors.slug}
        />
        <AdminFieldError message={fieldErrors.slug} />
      </div>
      <div>
        <AdminLabel htmlFor='article-excerpt'>
          {t('ui.common.excerpt')}
        </AdminLabel>
        <textarea
          id='article-excerpt'
          value={values.excerpt}
          onChange={(e) => set('excerpt', e.target.value)}
          className={`${multilineFieldClass} mt-2 rounded border bg-slate-50 p-2 text-sm ${fieldErrors.excerpt ? 'border-red-500' : 'border-slate-300'}`}
          rows={2}
          aria-invalid={fieldErrors.excerpt ? true : undefined}
        />
        <AdminFieldError message={fieldErrors.excerpt} />
      </div>
      <ArticleBodyField
        value={values.body}
        onChange={(v) => set('body', v)}
        error={fieldErrors.body}
      />
      <TaxonomyMultiSelect
        label={t('ui.forms.category')}
        options={categories}
        selected={values.categoryIds}
        onChange={(ids) => set('categoryIds', ids)}
        error={fieldErrors.categoryIds}
      />
      <TaxonomyMultiSelect
        label={t('ui.forms.tag')}
        options={tags}
        selected={values.tagIds}
        onChange={(ids) => set('tagIds', ids)}
        error={fieldErrors.tagIds}
      />
    </div>
  );
}
