import {
  localeMapToWire,
  resolveTranslatableString,
  wireToLocaleMap,
} from '@/lib/translatableContent';
import type { TranslatableWire } from '@/lib/types';

/** タクソノミ API の Wire 1 件 */
export interface TaxonomyTermWire {
  id: number;
  slug: string;
  name: TranslatableWire;
}

/** フォーム・一覧用のタクソノミ名称マップ */
export type TaxonomyNameMap = Record<string, string>;

/** 記事フォームのタクソノミ選択肢 */
export interface TaxonomyOption {
  id: number;
  nameMap: TaxonomyNameMap;
}

/**
 * Wire name をフォーム用 locale マップへ変換する
 *
 * @param wire          API Wire
 * @param primaryLocale 主言語 locale
 */
export function wireTaxonomyNameToMap(
  wire: TranslatableWire | undefined,
  primaryLocale: string,
): TaxonomyNameMap {
  return wireToLocaleMap(wire, primaryLocale);
}

/**
 * locale マップをタクソノミ name Wire へ変換する
 *
 * @param map           名称マップ
 * @param i18nEnabled   公開多言語 ON
 * @param primaryLocale 主言語 locale
 */
export function taxonomyNameMapToWire(
  map: TaxonomyNameMap,
  i18nEnabled: boolean,
  primaryLocale: string,
): TranslatableWire {
  return localeMapToWire(map, i18nEnabled, primaryLocale);
}

/**
 * 訪問者 / 編集 locale で名称を 1 値に解決する（f2 フォールバック）
 *
 * @param nameMap         名称マップ
 * @param locale          優先 locale
 * @param fallbackLocale  フォールバック locale
 */
export function resolveTaxonomyName(
  nameMap: TaxonomyNameMap,
  locale: string,
  fallbackLocale: string,
): string {
  return resolveTranslatableString(nameMap, locale, fallbackLocale);
}

/**
 * API Wire を記事フォーム用選択肢へ変換する
 *
 * @param term          タクソノミ Wire
 * @param primaryLocale 主言語 locale
 */
export function wireToTaxonomyOption(
  term: TaxonomyTermWire,
  primaryLocale: string,
): TaxonomyOption {
  return {
    id: term.id,
    nameMap: wireTaxonomyNameToMap(term.name, primaryLocale),
  };
}

/**
 * API Wire を管理タクソノミ行へ変換する
 *
 * @param term          タクソノミ Wire
 * @param primaryLocale 主言語 locale
 */
export function wireToTaxonomyTerm(
  term: TaxonomyTermWire,
  primaryLocale: string,
): {
  id: number;
  slug: string;
  nameMap: TaxonomyNameMap;
} {
  return {
    id: term.id,
    slug: term.slug,
    nameMap: wireTaxonomyNameToMap(term.name, primaryLocale),
  };
}
