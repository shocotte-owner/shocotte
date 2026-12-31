import {
  AdminEditFormActions,
  AdminEditPreviewToggle,
  type AdminFormMode,
} from '@/components/admin/AdminEditPreviewToggle';
import { ArticlePreview } from '@/components/admin/ArticlePreview';
import { AdminPageSection } from '@/components/admin/ui';
import { useAdminListBackHref } from '@/hooks/useAdminListBackHref';
import { useContentEditLocale } from '@/hooks/useContentEditLocale';
import type { TaxonomyOption } from '@/lib/taxonomyTranslatable';
import { primaryTaxonomyLabel } from '@/lib/themePreview/primaryTaxonomyLabel';
import type { TranslatableFieldMaps } from '@/lib/types';
import type React from 'react';
import { ArticleFormEditPanel } from './ArticleFormEditPanel';
import type { ArticleFormSet, ArticleFormValues } from './articleFormTypes';

/** 記事フォームの入力 UI（編集 / プレビュー切替） */
export function ArticleFormFields({
  values,
  set,
  translatableMaps,
  categories,
  tags,
  banner,
  fieldErrors,
  saving,
  onSubmit,
  mode,
  onModeChange,
}: {
  values: ArticleFormValues;
  set: ArticleFormSet;
  translatableMaps: TranslatableFieldMaps;
  categories: TaxonomyOption[];
  tags: TaxonomyOption[];
  banner: string | null;
  fieldErrors: Record<string, string>;
  saving: boolean;
  onSubmit: (e: React.SubmitEvent) => void;
  mode: AdminFormMode;
  onModeChange: (mode: AdminFormMode) => void;
}) {
  const { editLocale, fallbackLocale } = useContentEditLocale();
  const backHref = useAdminListBackHref('/admin/articles');

  return (
    <AdminPageSection>
      <AdminEditFormActions
        mode={mode}
        formId='article-form'
        saving={saving}
        backHref={backHref}
      />
      <AdminEditPreviewToggle mode={mode} onModeChange={onModeChange} />
      {mode === 'preview' ? (
        <ArticlePreview
          values={values}
          categoryLabel={primaryTaxonomyLabel(
            values.categoryIds,
            categories,
            editLocale,
            fallbackLocale,
          )}
          tagLabel={primaryTaxonomyLabel(
            values.tagIds,
            tags,
            editLocale,
            fallbackLocale,
          )}
        />
      ) : (
        <ArticleFormEditPanel
          values={values}
          set={set}
          translatableMaps={translatableMaps}
          categories={categories}
          tags={tags}
          banner={banner}
          fieldErrors={fieldErrors}
          onSubmit={onSubmit}
        />
      )}
    </AdminPageSection>
  );
}
