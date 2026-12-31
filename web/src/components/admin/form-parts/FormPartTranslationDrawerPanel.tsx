import { FormPartOptionsEditor } from '@/components/admin/form-parts/FormPartOptionsEditor';
import {
  getFormPartLabelValue,
  getFormPartOptionsValue,
  setFormPartLabelValue,
  setFormPartOptionsValue,
  type FormPartTranslatableMaps,
} from '@/components/admin/form-parts/formPartTranslatable';
import { partTypeNeedsOptions } from '@/components/admin/form-parts/formPartTypeHelpers';
import { AdminFieldError, AdminInput, AdminLabel } from '@/components/admin/ui';
import { useAdminI18n } from '@/hooks/useAdminI18n';
import { useContentEditLocale } from '@/hooks/useContentEditLocale';
import type { AdminFormPartWire } from '@/lib/types';
import { formPartFieldError } from '@/lib/validationErrors';

/** フォームパーツ翻訳ドロワーの編集本体 */
export function FormPartTranslationDrawerPanel({
  part,
  index,
  maps,
  onMapsChange,
  fieldErrors,
  onClearFieldError,
}: {
  part: AdminFormPartWire;
  index: number;
  maps: FormPartTranslatableMaps;
  onMapsChange: (maps: FormPartTranslatableMaps) => void;
  fieldErrors: Record<string, string>;
  onClearFieldError?: (key: string) => void;
}) {
  const { t } = useAdminI18n();
  const { editLocale } = useContentEditLocale();
  const label = getFormPartLabelValue(maps, part.fieldKey, editLocale);
  const labelError = formPartFieldError(fieldErrors, index, 'label');

  return (
    <div className='space-y-4'>
      <div>
        <AdminLabel htmlFor={`part-translate-label-${index}`}>
          {t('ui.common.label')}
        </AdminLabel>
        <AdminInput
          id={`part-translate-label-${index}`}
          value={label}
          onChange={(e) => {
            onClearFieldError?.(`formParts.${index}.label`);
            onMapsChange(
              setFormPartLabelValue(
                maps,
                part.fieldKey,
                editLocale,
                e.target.value,
              ),
            );
          }}
          className='mt-2'
          required
          error={labelError}
        />
        <AdminFieldError message={labelError} />
      </div>
      {partTypeNeedsOptions(part.partType) && (
        <FormPartOptionsEditor
          index={index}
          options={getFormPartOptionsValue(maps, part.fieldKey, editLocale)}
          onChange={(options) => {
            onClearFieldError?.(`formParts.${index}.options`);
            onMapsChange(
              setFormPartOptionsValue(maps, part.fieldKey, editLocale, options),
            );
          }}
          error={formPartFieldError(fieldErrors, index, 'options')}
        />
      )}
    </div>
  );
}
