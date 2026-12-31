import {
  isPickerDateDisabled,
  mergeDatePickerDisabled,
} from '@/lib/datePickerBounds';
import type { DatePickerRangePreset } from '@/lib/datePickerRange';
import { resolveDatePickerMonths } from '@/lib/datePickerRange';
import type { Locale } from 'date-fns';
import { format, startOfDay } from 'date-fns';
import { DayPicker } from 'react-day-picker';

const WEEKEND_MODIFIERS = {
  weekendSunday: { dayOfWeek: [0] },
  weekendSaturday: { dayOfWeek: [6] },
};

const WEEKEND_MODIFIER_CLASS_NAMES = {
  weekendSunday: 'rdp-weekend-sunday',
  weekendSaturday: 'rdp-weekend-saturday',
};

/** 日付ピッカーポップオーバー props */
type DatePickerPopoverProps = {
  panelId: string;
  dialogLabel: string;
  value: string;
  selected: Date | undefined;
  locale: Locale;
  rangePreset: DatePickerRangePreset;
  minDate?: string;
  maxDate?: string;
  panelClassName: string;
  todayLabel: string;
  clearLabel: string;
  todayButtonClassName: string;
  clearButtonClassName: string;
  footerClassName: string;
  onChange: (value: string) => void;
  onClose: () => void;
};

/** 日付ピッカーのカレンダーパネル（管理・公開で共用） */
export function DatePickerPopover({
  panelId,
  dialogLabel,
  value,
  selected,
  locale,
  rangePreset,
  minDate,
  maxDate,
  panelClassName,
  todayLabel,
  clearLabel,
  todayButtonClassName,
  clearButtonClassName,
  footerClassName,
  onChange,
  onClose,
}: DatePickerPopoverProps) {
  const today = new Date();
  const todayDay = startOfDay(today);
  const {
    startMonth,
    endMonth,
    reverseYears,
    disabled: presetDisabled,
  } = resolveDatePickerMonths(rangePreset, today);
  const disabled = mergeDatePickerDisabled(presetDisabled, minDate, maxDate);
  const todayDisabled = isPickerDateDisabled(todayDay, disabled);
  const calendarMonth =
    rangePreset === 'publish'
      ? selected !== undefined && selected >= todayDay
        ? selected
        : todayDay
      : rangePreset === 'formBirthdate'
        ? selected !== undefined && selected <= todayDay
          ? selected
          : todayDay
        : (selected ?? todayDay);

  return (
    <div
      id={panelId}
      role='dialog'
      aria-label={dialogLabel}
      className={`shocotte-day-picker ${panelClassName}`.trim()}
    >
      <DayPicker
        mode='single'
        required={false}
        selected={selected}
        defaultMonth={calendarMonth}
        today={today}
        locale={locale}
        weekStartsOn={locale.options?.weekStartsOn ?? 0}
        captionLayout='dropdown'
        hideNavigation
        navLayout='after'
        startMonth={startMonth}
        endMonth={endMonth}
        reverseYears={reverseYears}
        disabled={disabled}
        modifiers={WEEKEND_MODIFIERS}
        modifiersClassNames={WEEKEND_MODIFIER_CLASS_NAMES}
        onSelect={(d) => {
          onChange(d === undefined ? '' : format(d, 'yyyy-MM-dd'));
          onClose();
        }}
      />
      <div className={footerClassName}>
        <button
          type='button'
          className={todayButtonClassName}
          disabled={todayDisabled}
          onClick={() => {
            if (todayDisabled) {
              return;
            }
            onChange(format(today, 'yyyy-MM-dd'));
            onClose();
          }}
        >
          {todayLabel}
        </button>
        <button
          type='button'
          className={clearButtonClassName}
          disabled={value === ''}
          onClick={() => {
            onChange('');
            onClose();
          }}
        >
          {clearLabel}
        </button>
      </div>
    </div>
  );
}
