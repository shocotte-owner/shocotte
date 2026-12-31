import { intlDisplayLocale } from '@/lib/intlDisplayLocale';

/**
 * 公開側の日時を訪問者 locale × Intl で整形する
 *
 * タイムゾーンは実行環境既定（`APP_TIMEZONE` は渡さない）。
 *
 * @param iso API の ISO 日時
 * @param locale 訪問者 locale
 */
export function formatVisitorDateTime(iso: string, locale: string): string {
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) {
    return iso;
  }

  return parsed.toLocaleString(intlDisplayLocale(locale));
}
