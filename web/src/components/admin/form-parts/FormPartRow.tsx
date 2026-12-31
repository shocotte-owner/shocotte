import { FormPartBasicFields } from '@/components/admin/form-parts/FormPartBasicFields';
import { FormPartOptionsEditor } from '@/components/admin/form-parts/FormPartOptionsEditor';
import { FormPartRegexField } from '@/components/admin/form-parts/FormPartRegexField';
import {
  partTypeIsDatepicker,
  partTypeNeedsOptions,
  partTypeNeedsValidationRegex,
} from '@/components/admin/form-parts/formPartTypeHelpers';
import {
  AdminButton,
  AdminIconActionButton,
  AdminPanel,
} from '@/components/admin/ui';
import { useAdminI18n } from '@/hooks/useAdminI18n';
import { useContentEditLocale } from '@/hooks/useContentEditLocale';
import type { AdminFormPartWire } from '@/lib/types';
import { formPartFieldError } from '@/lib/validationErrors';

/** 日付パーツの生年月日オプション */
function DatepickerBirthdateOption({
  part,
  onChange,
}: {
  part: AdminFormPartWire;
  onChange: (part: AdminFormPartWire) => void;
}) {
  const { t } = useAdminI18n();

  return (
    <div className='space-y-1'>
      <label className='flex items-center gap-2 text-sm'>
        <input
          type='checkbox'
          checked={part.birthdate ?? false}
          onChange={(e) => onChange({ ...part, birthdate: e.target.checked })}
        />
        {t('ui.formParts.birthdate')}
      </label>
      <p className='text-xs text-slate-500'>
        {t('ui.formParts.birthdateHint')}
      </p>
    </div>
  );
}

/** パーツ行ヘッダー（番号・並び替え・削除） */
function FormPartRowHeader({
  index,
  total,
  isNewlyAdded,
  onRemove,
  onMoveUp,
  onMoveDown,
  onTranslate,
  showTranslate,
}: {
  index: number;
  total: number;
  isNewlyAdded: boolean;
  onRemove: () => void;
  onMoveUp: () => void;
  onMoveDown: () => void;
  onTranslate: () => void;
  showTranslate: boolean;
}) {
  const { t } = useAdminI18n();

  return (
    <div className='flex items-center justify-between gap-2'>
      <div className='flex flex-wrap items-center gap-2'>
        <p className='text-sm font-semibold text-slate-700'>
          {t('ui.common.partNumber', { n: index + 1 })}
        </p>
        {isNewlyAdded ? (
          <span className='rounded border border-amber-500 bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-900'>
            {t('ui.common.newlyAdded')}
          </span>
        ) : null}
      </div>
      <div className='flex flex-wrap gap-2'>
        {showTranslate ? (
          <AdminButton type='button' variant='secondary' onClick={onTranslate}>
            {t('ui.formParts.translate')}
          </AdminButton>
        ) : null}
        <AdminButton
          type='button'
          variant='ghost'
          disabled={index === 0}
          onClick={onMoveUp}
        >
          {t('ui.common.moveUp')}
        </AdminButton>
        <AdminButton
          type='button'
          variant='ghost'
          disabled={index >= total - 1}
          onClick={onMoveDown}
        >
          {t('ui.common.moveDown')}
        </AdminButton>
        <AdminIconActionButton action='delete' onClick={onRemove} />
      </div>
    </div>
  );
}

/** フォームパーツ 1 行分の編集 UI */
export function FormPartRow({
  part,
  index,
  total,
  isNewlyAdded,
  onChange,
  onRemove,
  onMoveUp,
  onMoveDown,
  onTranslate,
  fieldErrors,
  onClearFieldError,
}: {
  part: AdminFormPartWire;
  index: number;
  total: number;
  isNewlyAdded: boolean;
  onChange: (part: AdminFormPartWire) => void;
  onRemove: () => void;
  onMoveUp: () => void;
  onMoveDown: () => void;
  onTranslate: () => void;
  fieldErrors: Record<string, string>;
  onClearFieldError?: (key: string) => void;
}) {
  const { showSwitcher } = useContentEditLocale();
  const displayPart: AdminFormPartWire = {
    ...part,
    label: typeof part.label === 'string' ? part.label : '',
  };

  return (
    <AdminPanel
      className={`space-y-3 ${
        isNewlyAdded
          ? 'border-2 border-amber-500 bg-amber-50/60 shadow-sm ring-2 ring-amber-200/80'
          : ''
      }`.trim()}
    >
      <FormPartRowHeader
        index={index}
        total={total}
        isNewlyAdded={isNewlyAdded}
        onRemove={onRemove}
        onMoveUp={onMoveUp}
        onMoveDown={onMoveDown}
        onTranslate={onTranslate}
        showTranslate={showSwitcher}
      />
      <FormPartBasicFields
        part={displayPart}
        index={index}
        onChange={onChange}
        fieldErrors={fieldErrors}
        onClearFieldError={onClearFieldError}
      />
      {partTypeNeedsOptions(part.partType) && (
        <FormPartOptionsEditor
          index={index}
          options={
            Array.isArray(displayPart.options) ? displayPart.options : []
          }
          onChange={(options) => {
            onClearFieldError?.(`formParts.${index}.options`);
            onChange({ ...part, options });
          }}
          error={formPartFieldError(fieldErrors, index, 'options')}
        />
      )}
      {partTypeNeedsValidationRegex(part.partType) && (
        <FormPartRegexField
          part={part}
          index={index}
          onChange={onChange}
          error={formPartFieldError(fieldErrors, index, 'validationRegex')}
          onClearFieldError={onClearFieldError}
        />
      )}
      {partTypeIsDatepicker(part.partType) ? (
        <DatepickerBirthdateOption part={displayPart} onChange={onChange} />
      ) : null}
    </AdminPanel>
  );
}
