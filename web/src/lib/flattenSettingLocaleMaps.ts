/** locale マップのキー（ja / en など） */
const LOCALE_KEY_PATTERN = /^[a-z]{2}(-[A-Za-z0-9]{1,8})*$/;

/**
 * 値が locale → 文字列のマップか
 */
function isLocaleStringMap(value: unknown): value is Record<string, string> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return false;
  }

  const entries = Object.entries(value);
  if (entries.length === 0) {
    return false;
  }

  return entries.every(
    ([key, text]) => LOCALE_KEY_PATTERN.test(key) && typeof text === 'string',
  );
}

/**
 * JSON 木の locale マップを主言語の文字列に落とす
 */
function flattenLocaleMapsInTree(
  value: unknown,
  primaryLocale: string,
): unknown {
  if (isLocaleStringMap(value)) {
    return value[primaryLocale] ?? value.ja ?? Object.values(value)[0] ?? '';
  }

  if (Array.isArray(value)) {
    return value.map((item) => flattenLocaleMapsInTree(item, primaryLocale));
  }

  if (typeof value === 'object' && value !== null) {
    return Object.fromEntries(
      Object.entries(value).map(([key, nested]) => [
        key,
        flattenLocaleMapsInTree(nested, primaryLocale),
      ]),
    );
  }

  return value;
}

/**
 * 設定値の locale マップを主言語へ落とす（公開多言語 OFF の復元 PUT 用）
 *
 * @param raw 一覧 API の value
 * @param primaryLocale 主言語
 */
export function flattenSettingValueToPrimaryLocale(
  raw: string,
  primaryLocale: string,
): string {
  try {
    const parsed: unknown = JSON.parse(raw);
    const flattened = flattenLocaleMapsInTree(parsed, primaryLocale);
    if (typeof flattened === 'string') {
      return flattened;
    }

    return JSON.stringify(flattened);
  } catch {
    return raw;
  }
}
