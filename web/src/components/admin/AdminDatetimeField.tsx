import { AdminDatePicker } from '@/components/admin/AdminDatePicker';
import { useAdminI18n } from '@/hooks/useAdminI18n';
import {
  clampPublishTime,
  publishHourOptions,
  publishMinuteOptions,
} from '@/lib/datePickerRange';
import { joinDatetimeLocal, splitDatetimeLocal } from '@/lib/datetimeLocal';
import { AdminSelect } from './ui';

/** 公開日時（`YYYY-MM-DDTHH:mm`）。日付は react-day-picker、時刻はセレクト */
export function AdminDatetimeField({
  id,
  value,
  onChange,
  className = '',
  error,
}: {
  id: string;
  value: string;
  onChange: (value: string) => void;
  className?: string;
  error?: string;
}) {
  const { t } = useAdminI18n();
  const { date, time } = splitDatetimeLocal(value);
  const [hour, minute] = time ? time.split(':') : ['00', '00'];
  const hours = publishHourOptions(date, hour);
  const minutes = publishMinuteOptions(date, hour, minute);
  const safeHour = hours.includes(hour) ? hour : (hours[0] ?? '00');
  const safeMinute = minutes.includes(minute) ? minute : (minutes[0] ?? '00');

  /** 時刻を更新して公開日時を変更する */
  function setTime(nextHour: string, nextMinute: string) {
    if (!date) {
      return;
    }
    onChange(
      joinDatetimeLocal(
        date,
        clampPublishTime(date, `${nextHour}:${nextMinute}`),
      ),
    );
  }

  return (
    <div
      className={`mt-2 flex flex-wrap items-center gap-2 ${className}`.trim()}
    >
      <AdminDatePicker
        id={id}
        value={date}
        error={error}
        rangePreset='publish'
        onChange={(nextDate) => {
          if (!nextDate) {
            onChange('');
            return;
          }
          const nextTime = clampPublishTime(nextDate, time || '00:00');
          onChange(joinDatetimeLocal(nextDate, nextTime));
        }}
      />
      {date ? (
        <div className='flex items-center gap-1'>
          <AdminSelect
            id={`${id}-hour`}
            value={safeHour}
            onChange={(e) => setTime(e.target.value, safeMinute)}
            className='w-20'
            error={error}
            aria-label={t('ui.datePicker.hour')}
          >
            {hours.map((h) => (
              <option key={h} value={h}>
                {h}
              </option>
            ))}
          </AdminSelect>
          <span className='text-sm text-slate-500'>:</span>
          <AdminSelect
            id={`${id}-minute`}
            value={safeMinute}
            onChange={(e) => setTime(safeHour, e.target.value)}
            className='w-20'
            error={error}
            aria-label={t('ui.datePicker.minute')}
            disabled={minutes.length === 0}
          >
            {minutes.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </AdminSelect>
        </div>
      ) : null}
    </div>
  );
}
