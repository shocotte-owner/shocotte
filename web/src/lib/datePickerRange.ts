import { startOfDay, startOfMonth } from 'date-fns';
import type { Matcher } from 'react-day-picker';
import { match } from 'ts-pattern';

/** 公開日時（管理画面） */
export type DatePickerRangePreset = 'publish' | 'formDefault' | 'formBirthdate';

/** 日付ピッカーの表示可能な月範囲と無効日設定 */
type DatePickerMonthRange = {
  startMonth: Date;
  endMonth: Date;
  reverseYears: boolean;
  disabled?: Matcher | Matcher[];
};

/** 公開フォーム datepicker（既定）— 120 年前から 50 年後まで */
export function formDefaultDatePickerMonths(
  today = new Date(),
): DatePickerMonthRange {
  const todayDay = startOfDay(today);
  const y = todayDay.getFullYear();
  return {
    startMonth: new Date(y - 120, 0, 1),
    endMonth: new Date(y + 50, 11, 1),
    reverseYears: false,
  };
}

/** 生年月日フォーム — 120 年前から今日まで（未来日不可） */
export function formBirthdateDatePickerMonths(
  today = new Date(),
): DatePickerMonthRange {
  const todayDay = startOfDay(today);
  const y = todayDay.getFullYear();
  return {
    startMonth: new Date(y - 120, 0, 1),
    endMonth: startOfMonth(todayDay),
    reverseYears: false,
    disabled: { after: todayDay },
  };
}

/** 公開日時 — 今日以降のみ */
export function publishDatePickerMonths(
  today = new Date(),
): DatePickerMonthRange {
  const todayDay = startOfDay(today);
  const y = todayDay.getFullYear();
  return {
    startMonth: startOfMonth(todayDay),
    endMonth: new Date(y + 10, 11, 1),
    reverseYears: true,
    disabled: { before: todayDay },
  };
}

/** プリセットから年月ドロップダウン範囲を解決 */
export function resolveDatePickerMonths(
  preset: DatePickerRangePreset,
  today = new Date(),
): DatePickerMonthRange {
  return match(preset)
    .with('publish', () => publishDatePickerMonths(today))
    .with('formBirthdate', () => formBirthdateDatePickerMonths(today))
    .otherwise(() => formDefaultDatePickerMonths(today));
}

const PUBLISH_HOURS = Array.from({ length: 24 }, (_, i) =>
  String(i).padStart(2, '0'),
);
const PUBLISH_MINUTES = Array.from({ length: 60 }, (_, i) =>
  String(i).padStart(2, '0'),
);

/** 数値を 2 桁ゼロ埋め文字列にする */
function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

/** 今日の日付を YYYY-MM-DD 形式で返す */
export function formatTodayIso(now = new Date()): string {
  return `${now.getFullYear()}-${pad2(now.getMonth() + 1)}-${pad2(now.getDate())}`;
}

/**
 * 選択中の値を候補へ必ず含める（過去時刻の再表示でセレクトが空にならないようにする）
 */
function withSelectedOption(options: string[], selected: string): string[] {
  if (!selected || options.includes(selected)) {
    return options;
  }
  return [...options, selected].sort((a, b) => Number(a) - Number(b));
}

/**
 * 公開日時の時セレクト候補。今日は現在時以降に絞るが、保存済みの時は残す
 */
export function publishHourOptions(
  date: string,
  selectedHour: string,
  now = new Date(),
): string[] {
  if (!date || date !== formatTodayIso(now)) {
    return PUBLISH_HOURS;
  }
  const filtered = PUBLISH_HOURS.filter((h) => Number(h) >= now.getHours());
  return withSelectedOption(filtered, selectedHour);
}

/**
 * 公開日時の分セレクト候補。今日かつ現在時は現在分以降に絞るが、保存済みの分は残す
 */
export function publishMinuteOptions(
  date: string,
  hour: string,
  selectedMinute: string,
  now = new Date(),
): string[] {
  if (!date || date !== formatTodayIso(now)) {
    return PUBLISH_MINUTES;
  }
  const nowHour = now.getHours();
  const pickedHour = Number(hour);
  const filtered =
    pickedHour > nowHour
      ? PUBLISH_MINUTES
      : pickedHour < nowHour
        ? []
        : PUBLISH_MINUTES.filter((m) => Number(m) >= now.getMinutes());
  return withSelectedOption(filtered, selectedMinute);
}

/** 公開日時用 — 今日なら現在時刻以降の HH:mm に丸める */
export function clampPublishTime(
  date: string,
  time: string,
  now = new Date(),
): string {
  if (!date || !time) {
    return time || '00:00';
  }
  if (date !== formatTodayIso(now)) {
    return time;
  }
  const [h, m] = time.split(':').map(Number);
  const picked = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
    h,
    m,
  );
  if (picked.getTime() >= now.getTime()) {
    return time;
  }
  return `${pad2(now.getHours())}:${pad2(now.getMinutes())}`;
}
