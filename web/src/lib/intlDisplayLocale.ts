import { normalizeLocaleTag } from '@/lib/localeTag';

/**
 * Intl に渡す locale（短いタグ正規化）
 *
 * `ja` 以外を一律 `en-US` に落とさない。
 *
 * @param displayLocale Admin / 公開などの locale コード
 */
export function intlDisplayLocale(displayLocale: string): string {
  const trimmed = normalizeLocaleTag(displayLocale);
  if (trimmed === '') {
    return 'en';
  }

  try {
    const [canonical] = Intl.getCanonicalLocales(trimmed);

    return canonical ?? trimmed;
  } catch {
    return trimmed;
  }
}
