import {
  AdminFieldError,
  AdminInput,
  AdminLabel,
  AdminSelect,
} from '@/components/admin/ui';
import { useAdminI18n } from '@/hooks/useAdminI18n';
import type { AdminFormPartWire, FormPartType } from '@/lib/types';
import { formPartFieldError } from '@/lib/validationErrors';
import { PART_TYPE_VALUES, partWithType } from './formPartTypeHelpers';

/** フォームパーツの基本項目（種別・キー・ラベル・必須） */
export function FormPartBasicFields({
  part,
  index,
  onChange,
  fieldErrors,
  onClearFieldError,
}: {
  part: AdminFormPartWire;
  index: number;
  onChange: (part: AdminFormPartWire) => void;
  fieldErrors: Record<string, string>;
  onClearFieldError?: (key: string) => void;
}) {
  const { t } = useAdminI18n();
  const fieldKeyError = formPartFieldError(fieldErrors, index, 'fieldKey');
  const labelError = formPartFieldError(fieldErrors, index, 'label');
  const partTypeError = formPartFieldError(fieldErrors, index, 'partType');

  /** パーツ項目更新とフィールドエラー消去 */
  function patch(field: string, next: AdminFormPartWire) {
    onClearFieldError?.(`formParts.${index}.${field}`);
    onChange(next);
  }

  return (
    <>
      <div>
        <AdminLabel htmlFor={`part-type-${index}`}>
          {t('ui.common.type')}
        </AdminLabel>
        <AdminSelect
          id={`part-type-${index}`}
          value={part.partType}
          onChange={(e) =>
            patch(
              'partType',
              partWithType(part, e.target.value as FormPartType),
            )
          }
          className='mt-2'
          error={partTypeError}
        >
          {PART_TYPE_VALUES.map((value) => (
            <option key={value} value={value}>
              {t(`ui.formParts.types.${value}`)}
            </option>
          ))}
        </AdminSelect>
        <AdminFieldError message={partTypeError} />
      </div>
      <div>
        <AdminLabel htmlFor={`part-field-key-${index}`}>
          {t('ui.forms.fieldKey')}
        </AdminLabel>
        <AdminInput
          id={`part-field-key-${index}`}
          value={part.fieldKey}
          onChange={(e) =>
            patch('fieldKey', { ...part, fieldKey: e.target.value })
          }
          className='mt-2 font-mono text-xs'
          placeholder='companyName'
          required
          error={fieldKeyError}
        />
        <AdminFieldError message={fieldKeyError} />
      </div>
      <div>
        <AdminLabel htmlFor={`part-label-${index}`}>
          {t('ui.common.label')}
        </AdminLabel>
        <AdminInput
          id={`part-label-${index}`}
          value={typeof part.label === 'string' ? part.label : ''}
          onChange={(e) => patch('label', { ...part, label: e.target.value })}
          className='mt-2'
          required
          error={labelError}
        />
        <AdminFieldError message={labelError} />
      </div>
      <label className='flex items-center gap-2 text-sm'>
        <input
          type='checkbox'
          checked={part.required}
          onChange={(e) =>
            patch('required', { ...part, required: e.target.checked })
          }
        />
        {t('ui.common.required')}
      </label>
    </>
  );
}
