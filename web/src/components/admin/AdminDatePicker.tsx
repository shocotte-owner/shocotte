import { DatePickerField } from '@/components/date-picker/DatePickerField';
import { useAdminI18n } from '@/hooks/useAdminI18n';
import type { DatePickerRangePreset } from '@/lib/datePickerRange';

/** 管理画面日付ピッカー props */
type AdminDatePickerProps = {
  id: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
  error?: string;
  disabled?: boolean;
  rangePreset?: DatePickerRangePreset;
  minDate?: string;
  maxDate?: string;
};

/** 管理画面用日付ピッカー（値は `YYYY-MM-DD`）。既定は前後制限なし */
export function AdminDatePicker({
  id,
  value,
  onChange,
  placeholder,
  className = '',
  error,
  disabled = false,
  rangePreset = 'formDefault',
  minDate,
  maxDate,
}: AdminDatePickerProps) {
  const { t, locale } = useAdminI18n();
  const hasError = Boolean(error);
  const borderClass = hasError ? 'border-red-500' : 'border-slate-300';

  return (
    <DatePickerField
      id={id}
      value={value}
      onChange={onChange}
      locale={locale}
      placeholder={placeholder ?? t('ui.datePicker.unset')}
      dialogLabel={t('ui.datePicker.selectDate')}
      todayLabel={t('ui.datePicker.today')}
      clearLabel={t('ui.datePicker.clear')}
      rangePreset={rangePreset}
      minDate={minDate}
      maxDate={maxDate}
      ariaInvalid={hasError}
      disabled={disabled}
      rootClassName={`min-w-48 flex-1 ${className}`.trim()}
      triggerClassName={`flex w-full items-center justify-between rounded border ${borderClass} bg-slate-50 p-2 text-left text-sm text-slate-900 disabled:opacity-50`}
      placeholderClassName='text-slate-400'
      panelClassName='admin-day-picker absolute top-full left-0 z-50 mt-1 w-max max-w-[min(100vw-2rem,24rem)] rounded-lg border border-slate-300 bg-white p-3 text-slate-900 shadow-lg'
      footerClassName='mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-3 text-sm'
      todayButtonClassName='rounded px-2 py-1 text-slate-700 underline underline-offset-2 hover:bg-slate-100 disabled:opacity-40'
      clearButtonClassName='rounded px-2 py-1 text-slate-500 underline underline-offset-2 hover:bg-slate-100 disabled:opacity-40'
    />
  );
}
