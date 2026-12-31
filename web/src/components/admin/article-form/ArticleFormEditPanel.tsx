import { AdminFormAlerts } from '@/components/admin/AdminFormAlerts';
import { ContentEditLocaleSwitcher } from '@/components/admin/content-edit-locale/ContentEditLocaleSwitcher';
import { formAlertBanner } from '@/lib/formAlertBanner';
import type { TaxonomyOption } from '@/lib/taxonomyTranslatable';
import type { TranslatableFieldMaps } from '@/lib/types';
import type React from 'react';
import { ArticleFormMainFields } from './ArticleFormMainFields';
import { ArticleFormSidebar } from './ArticleFormSidebar';
import { ArticleTranslatableSummary } from './ArticleTranslatableSummary';
import type { ArticleFormSet, ArticleFormValues } from './articleFormTypes';

/** 記事フォームの編集モード UI */
export function ArticleFormEditPanel({
  values,
  set,
  translatableMaps,
  categories,
  tags,
  banner,
  fieldErrors,
  onSubmit,
}: {
  values: ArticleFormValues;
  set: ArticleFormSet;
  translatableMaps: TranslatableFieldMaps;
  categories: TaxonomyOption[];
  tags: TaxonomyOption[];
  banner: string | null;
  fieldErrors: Record<string, string>;
  onSubmit: (e: React.SubmitEvent) => void;
}) {
  return (
    <form id='article-form' onSubmit={onSubmit} noValidate>
      <AdminFormAlerts banner={formAlertBanner(banner, fieldErrors)} />

      <div className='mb-4 space-y-3'>
        <ContentEditLocaleSwitcher compact />
        <ArticleTranslatableSummary maps={translatableMaps} />
      </div>

      <div className='grid gap-6 lg:grid-cols-[1fr_340px]'>
        <ArticleFormMainFields
          values={values}
          set={set}
          categories={categories}
          tags={tags}
          fieldErrors={fieldErrors}
        />
        <ArticleFormSidebar
          values={values}
          set={set}
          fieldErrors={fieldErrors}
        />
      </div>
    </form>
  );
}
