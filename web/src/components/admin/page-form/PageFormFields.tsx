import {
  AdminEditFormActions,
  AdminEditPreviewToggle,
  type AdminFormMode,
} from '@/components/admin/AdminEditPreviewToggle';
import type { FormPartTranslatableMaps } from '@/components/admin/form-parts/formPartTranslatable';
import { PagePreview } from '@/components/admin/PagePreview';
import { AdminPageSection } from '@/components/admin/ui';
import { useAdminListBackHref } from '@/hooks/useAdminListBackHref';
import type { TaxonomyOption } from '@/lib/taxonomyTranslatable';
import type { AdminFormPartWire, TranslatableFieldMaps } from '@/lib/types';
import type React from 'react';
import { PageFormEditForm } from './PageFormEditForm';
import type { PageFormSet, PageFormValues } from './pageFormTypes';

/** 固定ページフォームの入力 UI */
export function PageFormFields({
  values,
  set,
  translatableMaps,
  formPartMaps,
  handleFormPartMapsChange,
  handleFormPartsChange,
  handleFormPartChange,
  categories,
  tags,
  banner,
  fieldErrors,
  clearFieldError,
  saving,
  onSubmit,
  mode,
  onModeChange,
}: {
  values: PageFormValues;
  set: PageFormSet;
  translatableMaps: TranslatableFieldMaps;
  formPartMaps: FormPartTranslatableMaps;
  handleFormPartMapsChange: (maps: FormPartTranslatableMaps) => void;
  handleFormPartsChange: (parts: AdminFormPartWire[]) => void;
  handleFormPartChange: (index: number, part: AdminFormPartWire) => void;
  categories: TaxonomyOption[];
  tags: TaxonomyOption[];
  banner: string | null;
  fieldErrors: Record<string, string>;
  clearFieldError: (key: string) => void;
  saving: boolean;
  onSubmit: (e: React.SubmitEvent) => void;
  mode: AdminFormMode;
  onModeChange: (mode: AdminFormMode) => void;
}) {
  const backHref = useAdminListBackHref('/admin/pages');

  return (
    <AdminPageSection>
      <AdminEditFormActions
        mode={mode}
        formId='page-form'
        saving={saving}
        backHref={backHref}
      />
      <AdminEditPreviewToggle mode={mode} onModeChange={onModeChange} />
      {mode === 'preview' ? (
        <PagePreview values={values} />
      ) : (
        <PageFormEditForm
          values={values}
          set={set}
          translatableMaps={translatableMaps}
          formPartMaps={formPartMaps}
          handleFormPartMapsChange={handleFormPartMapsChange}
          handleFormPartsChange={handleFormPartsChange}
          handleFormPartChange={handleFormPartChange}
          categories={categories}
          tags={tags}
          banner={banner}
          fieldErrors={fieldErrors}
          clearFieldError={clearFieldError}
          onSubmit={onSubmit}
        />
      )}
    </AdminPageSection>
  );
}
