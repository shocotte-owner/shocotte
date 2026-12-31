import { AuthFormField } from '@/components/auth/AuthFormFields';
import { match, P } from 'ts-pattern';
import {
  CheckboxMultiPartField,
  CheckboxSinglePartField,
  DatepickerPartField,
  RadioPartField,
  TextareaPartField,
} from './PublicFormPartFields';
import {
  inputTypeForPart,
  usesSingleLineFormPartChrome,
  type PublicFormPartFieldProps,
} from './publicFormHelpers';

/** パーツ種別に応じた公開フォーム入力 */
export function PublicFormPartField({
  part,
  value,
  onChange,
  error,
  disabled,
  hideLabel = false,
  chromeClassName,
}: PublicFormPartFieldProps) {
  const fieldProps = {
    value,
    onChange,
    error,
    disabled,
    hideLabel,
  };
  const lineChrome = usesSingleLineFormPartChrome(part)
    ? chromeClassName
    : undefined;

  return match(part)
    .with({ partType: 'textarea' }, (p) => (
      <TextareaPartField part={p} {...fieldProps} />
    ))
    .with(
      {
        partType: 'checkbox',
        options: P.when((opts) => (opts?.length ?? 0) > 0),
      },
      (p) => <CheckboxMultiPartField part={p} {...fieldProps} />,
    )
    .with({ partType: 'checkbox' }, (p) => (
      <CheckboxSinglePartField part={p} {...fieldProps} />
    ))
    .with({ partType: 'radio' }, (p) => (
      <RadioPartField part={p} {...fieldProps} />
    ))
    .with({ partType: 'datepicker' }, (p) => (
      <DatepickerPartField
        part={p}
        {...fieldProps}
        chromeClassName={lineChrome}
      />
    ))
    .otherwise((p) => (
      <AuthFormField
        id={`field-${p.fieldKey}`}
        label={`${p.label}${p.required ? ' *' : ''}`}
        type={inputTypeForPart(p)}
        value={value}
        onChange={onChange}
        error={error}
        required={p.required}
        disabled={disabled}
        hideLabel={hideLabel}
        inputClassName={lineChrome}
      />
    ));
}
