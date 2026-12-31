import { FormPartsEditor } from '@/components/admin/FormPartsEditor';
import type { FormPartTranslatableMaps } from '@/components/admin/form-parts/formPartTranslatable';
import { FormPageSettingsPanel } from '@/components/admin/page-form/FormPageSettingsPanel';
import type { AdminFormPartWire } from '@/lib/types';
import type { PageFormSet, PageFormValues } from './pageFormTypes';

/** フォーム種別固定ページの編集ブロック */
export function FormPageTypeFields({
  values,
  set,
  formPartMaps,
  onFormPartMapsChange,
  onFormPartsChange,
  onFormPartChange,
  fieldErrors,
  clearFieldError,
}: {
  values: PageFormValues;
  set: PageFormSet;
  formPartMaps: FormPartTranslatableMaps;
  onFormPartMapsChange: (maps: FormPartTranslatableMaps) => void;
  onFormPartsChange: (parts: AdminFormPartWire[]) => void;
  onFormPartChange: (index: number, part: AdminFormPartWire) => void;
  fieldErrors: Record<string, string>;
  clearFieldError: (key: string) => void;
}) {
  return (
    <>
      <FormPartsEditor
        parts={values.formParts}
        onChange={onFormPartsChange}
        onPartChange={onFormPartChange}
        formPartMaps={formPartMaps}
        onFormPartMapsChange={onFormPartMapsChange}
        fieldErrors={fieldErrors}
        onClearFieldError={clearFieldError}
      />
      <FormPageSettingsPanel
        values={values}
        set={set}
        fieldErrors={fieldErrors}
      />
    </>
  );
}
