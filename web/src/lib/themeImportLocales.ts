/** テーマ取込 manifest のフォールバック locale */
export const THEME_IMPORT_FALLBACK_LOCALE = 'ja';

const LOCALE_TAG_PATTERN = /^[A-Za-z]{2,8}(-[A-Za-z0-9]{1,8})*$/;

const THEME_STRING_KEY_PATTERN = /^[a-zA-Z][a-zA-Z0-9.]*$/;

/**
 * locale タグが BCP47 風の形式か
 *
 * @param raw locale コード
 */
export function isValidThemeImportLocaleTag(raw: string): boolean {
  const trimmed = raw.trim();
  if (trimmed === '' || trimmed.length > 64) {
    return false;
  }

  return LOCALE_TAG_PATTERN.test(trimmed);
}

/**
 * manifest strings のキー形式か
 *
 * @param key テーマ内キー
 */
export function isValidThemeImportStringKey(key: string): boolean {
  const trimmed = key.trim();
  if (trimmed === '' || trimmed.length > 120) {
    return false;
  }

  return THEME_STRING_KEY_PATTERN.test(trimmed);
}
