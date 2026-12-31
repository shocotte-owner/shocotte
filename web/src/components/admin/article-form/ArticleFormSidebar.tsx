import { AdminSeoFieldsPanel } from '@/components/admin/AdminSeoFieldsPanel';
import { ArticlePublishOptions } from './ArticlePublishOptions';
import type { ArticleFormSet, ArticleFormValues } from './articleFormTypes';

/** 記事フォームのサイドバー（公開設定・SEO） */
export function ArticleFormSidebar({
  values,
  set,
  fieldErrors,
}: {
  values: ArticleFormValues;
  set: ArticleFormSet;
  fieldErrors: Record<string, string>;
}) {
  return (
    <aside className='space-y-4'>
      <ArticlePublishOptions
        values={values}
        set={set}
        fieldErrors={fieldErrors}
      />
      <AdminSeoFieldsPanel
        idPrefix='article'
        metaTitle={values.metaTitle}
        metaDescription={values.metaDescription}
        onMetaTitleChange={(v) => set('metaTitle', v)}
        onMetaDescriptionChange={(v) => set('metaDescription', v)}
        fieldErrors={fieldErrors}
      />
    </aside>
  );
}
