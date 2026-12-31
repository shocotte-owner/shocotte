import { PublicFormDateField } from '@/components/site/PublicFormDateField';
import { usePublicI18n } from '@/hooks/usePublicI18n';
import type { FormPartWire } from '@/lib/types';
import { match } from 'ts-pattern';
import type { PublicFormPartFieldProps } from './publicFormHelpers';
import { publicTextareaClass, toggleCheckboxMulti } from './publicFormHelpers';

/**
 * パーツ見出し（テーマ側 label があるときは出さない）
 */
function PartFieldHeading({
  id,
  part,
  hideLabel,
  heading,
}: {
  id: string;
  part: FormPartWire;
  hideLabel?: boolean;
  heading: 'label' | 'legend';
}) {
  if (hideLabel) {
    return null;
  }

  const text = (
    <>
      {part.label}{' '}
      {part.required ? <span className='text-red-500'>*</span> : null}
    </>
  );

  return match(heading)
    .with('legend', () => (
      <p id={`${id}-label`} className='mb-2 text-sm font-medium'>
        {text}
      </p>
    ))
    .with('label', () => (
      <label htmlFor={id} className='mb-1 block text-sm font-medium'>
        {text}
      </label>
    ))
    .exhaustive();
}

/** テキストエリア型フォームパーツ */
export function TextareaPartField({
  part,
  value,
  onChange,
  error,
  disabled,
  hideLabel,
}: PublicFormPartFieldProps) {
  const id = `field-${part.fieldKey}`;

  return (
    <div>
      <PartFieldHeading
        id={id}
        part={part}
        hideLabel={hideLabel}
        heading='label'
      />
      <textarea
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        required={part.required}
        disabled={disabled}
        rows={6}
        aria-invalid={error ? true : undefined}
        className={publicTextareaClass(Boolean(error))}
      />
      {error && <p className='mt-1 text-sm text-red-600'>{error}</p>}
    </div>
  );
}

/** 複数選択チェックボックス型フォームパーツ */
export function CheckboxMultiPartField({
  part,
  value,
  onChange,
  error,
  disabled,
  hideLabel,
}: PublicFormPartFieldProps) {
  const id = `field-${part.fieldKey}`;

  return (
    <div role='group' aria-labelledby={hideLabel ? undefined : `${id}-label`}>
      <PartFieldHeading
        id={id}
        part={part}
        hideLabel={hideLabel}
        heading='legend'
      />
      <div className='flex flex-wrap gap-x-6 gap-y-2'>
        {(part.options ?? []).map((opt) => (
          <label key={opt} className='inline-flex items-center gap-2 text-sm'>
            <input
              type='checkbox'
              checked={value.split('|').filter(Boolean).includes(opt)}
              onChange={() => onChange(toggleCheckboxMulti(value, opt))}
              disabled={disabled}
              className='rounded border disabled:opacity-50'
            />
            {opt}
          </label>
        ))}
      </div>
      {error && <p className='mt-1 text-sm text-red-600'>{error}</p>}
    </div>
  );
}

/** 単一チェックボックス型フォームパーツ */
export function CheckboxSinglePartField({
  part,
  value,
  onChange,
  error,
  disabled,
  hideLabel,
}: PublicFormPartFieldProps) {
  return (
    <div>
      <label className='inline-flex items-center gap-2 text-sm font-medium'>
        <input
          type='checkbox'
          checked={value === '1'}
          onChange={(e) => onChange(e.target.checked ? '1' : '')}
          required={part.required}
          disabled={disabled}
          className='rounded border disabled:opacity-50'
        />
        {hideLabel ? null : (
          <>
            {part.label}{' '}
            {part.required ? <span className='text-red-500'>*</span> : null}
          </>
        )}
      </label>
      {error && <p className='mt-1 text-sm text-red-600'>{error}</p>}
    </div>
  );
}

/** ラジオボタン型フォームパーツ */
export function RadioPartField({
  part,
  value,
  onChange,
  error,
  disabled,
  hideLabel,
}: PublicFormPartFieldProps) {
  const id = `field-${part.fieldKey}`;

  return (
    <div role='group' aria-labelledby={hideLabel ? undefined : `${id}-label`}>
      <PartFieldHeading
        id={id}
        part={part}
        hideLabel={hideLabel}
        heading='legend'
      />
      <div className='space-y-2'>
        {(part.options ?? []).map((opt) => (
          <label key={opt} className='flex items-center gap-2 text-sm'>
            <input
              type='radio'
              name={part.fieldKey}
              value={opt}
              checked={value === opt}
              onChange={(e) => onChange(e.target.value)}
              disabled={disabled}
              className='disabled:opacity-50'
            />
            {opt}
          </label>
        ))}
      </div>
      {error && <p className='mt-1 text-sm text-red-600'>{error}</p>}
    </div>
  );
}

/** 日付ピッカー型フォームパーツ */
export function DatepickerPartField({
  part,
  value,
  onChange,
  error,
  disabled,
  hideLabel,
  chromeClassName,
}: PublicFormPartFieldProps) {
  const { t } = usePublicI18n();
  const id = `field-${part.fieldKey}`;
  const errId = `${id}-error`;

  return (
    <div>
      <PartFieldHeading
        id={id}
        part={part}
        hideLabel={hideLabel}
        heading='label'
      />
      <PublicFormDateField
        id={id}
        value={value}
        onChange={onChange}
        birthdateForm={part.birthdate ?? false}
        placeholder={t('ui.form.datePicker.placeholder')}
        todayLabel={t('ui.form.datePicker.today')}
        clearLabel={t('ui.form.datePicker.clear')}
        disabled={disabled}
        ariaInvalid={error ? true : undefined}
        ariaDescribedBy={error ? errId : undefined}
        ariaRequired={part.required || undefined}
        chromeClassName={chromeClassName}
      />
      {error && (
        <p id={errId} className='mt-1 text-sm text-red-600'>
          {error}
        </p>
      )}
    </div>
  );
}
