/** UTC シフトを避け `YYYY-MM-DD` からローカル日付成分だけで組み立てる */
export function isoDateStringToDate(iso: string): Date | undefined {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) {
    return undefined;
  }
  const [y, m, d] = iso.split('-').map((x) => Number(x));
  if (!Number.isFinite(y) || !Number.isFinite(m) || !Number.isFinite(d)) {
    return undefined;
  }
  return new Date(y, m - 1, d);
}
