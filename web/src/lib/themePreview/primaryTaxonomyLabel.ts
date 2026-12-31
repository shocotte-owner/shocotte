import type { TaxonomyOption } from '@/lib/taxonomyTranslatable';
import { resolveTaxonomyName } from '@/lib/taxonomyTranslatable';

/**
 * 選択タクソノミーから代表ラベルを返す（解決後名称の locale sort 先頭。未選択は空文字）
 *
 * @param ids             選択 ID
 * @param options         選択肢
 * @param locale          編集 / 表示 locale
 * @param fallbackLocale  フォールバック locale
 */
export function primaryTaxonomyLabel(
  ids: number[],
  options: TaxonomyOption[],
  locale: string,
  fallbackLocale: string,
): string {
  const names = options
    .filter((option) => ids.includes(option.id))
    .map((option) =>
      resolveTaxonomyName(option.nameMap, locale, fallbackLocale),
    )
    .sort((left, right) => left.localeCompare(right, locale));

  return names[0] ?? '';
}
