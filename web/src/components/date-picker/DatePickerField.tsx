import { useDismissibleOverlay } from '@/hooks/useDismissibleOverlay';
import { dateFnsLocale } from '@/lib/dateLocale';
import type { DatePickerRangePreset } from '@/lib/datePickerRange';
import { isoDateStringToDate } from '@/lib/isoDate';
import { format } from 'date-fns';
import { useCallback, useId, useRef, useState } from 'react';
import { DatePickerPopover } from './DatePickerPopover';

/** 日付ピッカーフィールド props */
type DatePickerFieldProps = {
  id: string;
  value: string;
  onChange: (value: string) => void;
  locale?: string;
  placeholder: string;
  dialogLabel: string;
  todayLabel: string;
  clearLabel: string;
  triggerClassName: string;
  placeholderClassName?: string;
  panelClassName: string;
  todayButtonClassName: string;
  clearButtonClassName: string;
  footerClassName: string;
  rootClassName?: string;
  rangePreset?: DatePickerRangePreset;
  minDate?: string;
  maxDate?: string;
  ariaDescribedBy?: string;
  ariaInvalid?: boolean;
  ariaRequired?: boolean;
  disabled?: boolean;
};

/** 日付ピッカー本体（値は `YYYY-MM-DD`） */
export function DatePickerField({
  id,
  value,
  onChange,
  locale = 'ja',
  placeholder,
  dialogLabel,
  todayLabel,
  clearLabel,
  triggerClassName,
  placeholderClassName,
  panelClassName,
  todayButtonClassName,
  clearButtonClassName,
  footerClassName,
  rootClassName = '',
  rangePreset = 'formDefault',
  minDate,
  maxDate,
  ariaDescribedBy,
  ariaInvalid,
  ariaRequired,
  disabled = false,
}: DatePickerFieldProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const panelId = useId();
  const close = useCallback(() => setOpen(false), []);
  useDismissibleOverlay(open, close, rootRef);

  const dfLocale = dateFnsLocale(locale);
  const selected = value === '' ? undefined : isoDateStringToDate(value);
  const displayLabel =
    selected !== undefined
      ? format(selected, 'PPP', { locale: dfLocale })
      : placeholder;

  return (
    <div
      ref={rootRef}
      className={`relative w-full text-left ${rootClassName}`.trim()}
    >
      <button
        id={id}
        type='button'
        className={triggerClassName}
        role='combobox'
        aria-expanded={open}
        aria-controls={panelId}
        aria-haspopup='dialog'
        aria-autocomplete='none'
        aria-invalid={ariaInvalid}
        aria-describedby={ariaDescribedBy}
        aria-required={ariaRequired}
        disabled={disabled}
        onClick={() => setOpen((o) => !o)}
      >
        <span
          className={selected === undefined ? placeholderClassName : undefined}
        >
          {displayLabel}
        </span>
      </button>
      {open && !disabled ? (
        <DatePickerPopover
          panelId={panelId}
          dialogLabel={dialogLabel}
          value={value}
          selected={selected}
          locale={dfLocale}
          rangePreset={rangePreset}
          minDate={minDate}
          maxDate={maxDate}
          panelClassName={panelClassName}
          todayLabel={todayLabel}
          clearLabel={clearLabel}
          todayButtonClassName={todayButtonClassName}
          clearButtonClassName={clearButtonClassName}
          footerClassName={footerClassName}
          onChange={onChange}
          onClose={close}
        />
      ) : null}
    </div>
  );
}
