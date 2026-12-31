/** datetime-local 入力用に ISO 文字列を変換 */
export function toDatetimeLocal(value: string | null | undefined): string {
  if (!value) {
    return '';
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return '';
  }
  /** 数値を 2 桁ゼロ埋め文字列にする */
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/** datetime-local 文字列を日付・時刻に分解 */
export function splitDatetimeLocal(value: string): {
  date: string;
  time: string;
} {
  if (!value.includes('T')) {
    return { date: '', time: '' };
  }
  const [date, time] = value.split('T');
  return { date: date ?? '', time: (time ?? '').slice(0, 5) };
}

/** 日付・時刻を datetime-local 文字列に結合 */
export function joinDatetimeLocal(date: string, time: string): string {
  if (!date) {
    return '';
  }
  return `${date}T${time || '00:00'}`;
}
