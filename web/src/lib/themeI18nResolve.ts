import type {
  ThemeI18nDictionary,
  ThemeI18nResolveContext,
} from '@/lib/themeI18nTypes';
import {
  isValidThemeImportLocaleTag,
  isValidThemeImportStringKey,
} from '@/lib/themeImportLocales';

/**
 * locale マップから 1 値を選ぶ（公開 translatable と同型の順序）
 *
 * @param map locale マップ
 * @param locale 優先 locale
 * @param fallback フォールバック locale
 */
function pickThemeStringFromMap(
  map: Record<string, string>,
  locale: string,
  fallback: string,
): string | null {
  const preferred = map[locale];
  if (preferred !== undefined && preferred !== '') {
    return preferred;
  }

  const fallbackText = map[fallback];
  if (fallbackText !== undefined && fallbackText !== '') {
    return fallbackText;
  }

  for (const text of Object.values(map)) {
    if (text !== '') {
      return text;
    }
  }

  return null;
}

/**
 * theme.i18n.json の 1 キー分の locale マップを読む
 *
 * @param key テーマ内キー
 * @param value JSON 値
 */
function readThemeI18nLocaleMapWire(
  key: string,
  value: unknown,
): Record<string, string> {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error(`theme.i18n.json: "${key}" must be a locale map object`);
  }

  const localeMap: Record<string, string> = {};
  for (const [locale, text] of Object.entries(value)) {
    if (!isValidThemeImportLocaleTag(locale)) {
      throw new Error(
        `theme.i18n.json: "${key}.${locale}" is not a valid locale code`,
      );
    }

    if (typeof text !== 'string') {
      throw new Error(`theme.i18n.json: "${key}.${locale}" must be a string`);
    }

    localeMap[locale] = text;
  }

  return localeMap;
}

/**
 * theme.i18n.json の Wire を検証して辞書へ変換する
 *
 * @param wire JSON 値
 */
export function parseThemeI18nDictionary(wire: unknown): ThemeI18nDictionary {
  if (wire === null || typeof wire !== 'object' || Array.isArray(wire)) {
    throw new Error('theme.i18n.json must be a JSON object');
  }

  const dictionary: ThemeI18nDictionary = {};
  for (const [key, value] of Object.entries(wire)) {
    if (!isValidThemeImportStringKey(key)) {
      throw new Error(`theme.i18n.json: invalid string key "${key}"`);
    }

    dictionary[key] = readThemeI18nLocaleMapWire(key, value);
  }

  return dictionary;
}

/**
 * 読み込み済み辞書からテーマ文言を解決する
 *
 * @param dictionary theme.i18n.json（無いとき null）
 * @param key テーマ内キー
 * @param context locale コンテキスト
 */
export function resolveThemeStringFromDictionary(
  dictionary: ThemeI18nDictionary | null,
  key: string,
  context: ThemeI18nResolveContext,
): string {
  if (dictionary === null) {
    return key;
  }

  const localeMap = dictionary[key];
  if (localeMap === undefined) {
    return key;
  }

  const preferredLocale = context.i18nEnabled
    ? context.locale
    : context.primaryLocale;

  const resolved = pickThemeStringFromMap(
    localeMap,
    preferredLocale,
    context.fallbackLocale,
  );

  return resolved ?? key;
}
