import { DatePickerField } from '@/components/date-picker/DatePickerField';
import { usePublicI18n } from '@/hooks/usePublicI18n';
import {
  formControlBorderClass,
  resolveAuthInputClassName,
} from '@/lib/formControlClass';

/** 公開フォーム日付欄 props */
type PublicFormDateFieldProps = {
  id: string;
  value: string;
  onChange: (value: string) => void;
  birthdateForm?: boolean;
  placeholder: string;
  todayLabel: string;
  clearLabel: string;
  disabled?: boolean;
  ariaDescribedBy?: string;
  ariaInvalid?: boolean;
  ariaRequired?: boolean;
  /** テーマの単行入力枠。未指定は既定の枠 */
  chromeClassName?: string;
};

/** 公開フォームの日付欄（値は `YYYY-MM-DD`） */
export function PublicFormDateField({
  id,
  value,
  onChange,
  birthdateForm = false,
  placeholder,
  todayLabel,
  clearLabel,
  disabled = false,
  ariaDescribedBy,
  ariaInvalid,
  ariaRequired,
  chromeClassName,
}: PublicFormDateFieldProps) {
  const { locale } = usePublicI18n();
  const hasError = Boolean(ariaInvalid);
  const chrome = chromeClassName
    ? resolveAuthInputClassName(chromeClassName, hasError)
    : `w-full rounded-md border bg-background p-2 text-sm text-foreground disabled:opacity-50 ${formControlBorderClass(hasError)}`;
  const fieldClass = `${chrome} appearance-none text-left`;

  return (
    <DatePickerField
      id={id}
      value={value}
      onChange={onChange}
      locale={locale}
      placeholder={placeholder}
      dialogLabel={placeholder}
      todayLabel={todayLabel}
      clearLabel={clearLabel}
      rangePreset={birthdateForm ? 'formBirthdate' : 'formDefault'}
      triggerClassName={fieldClass}
      placeholderClassName='text-muted'
      panelClassName='public-form-day-picker absolute top-full left-0 z-50 mt-1 w-max max-w-[min(100vw-2rem,24rem)] rounded-lg border border-border bg-background p-3 text-foreground shadow-lg'
      footerClassName='mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3 text-sm'
      todayButtonClassName='rounded text-accent underline decoration-accent underline-offset-2'
      clearButtonClassName='rounded text-muted underline underline-offset-2 disabled:opacity-40'
      ariaDescribedBy={ariaDescribedBy}
      ariaInvalid={ariaInvalid}
      ariaRequired={ariaRequired}
      disabled={disabled}
    />
  );
}
