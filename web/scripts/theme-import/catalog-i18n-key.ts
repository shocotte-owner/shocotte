/**
 * data-shocotte-i18n-key カタログ（3b: meta.strings と部品 HTML の結び）
 */

/** 部品 HTML のテーマ固有文言キー属性 */
export const THEME_I18N_KEY_ATTR = 'data-shocotte-i18n-key';

/** MCP / lint 向けのキー命名例（manifest strings のキーと一致させる） */
export const THEME_I18N_KEY_EXAMPLES = [
  'articleList.badge',
  'home.articlesTitle',
  'home.articlesLead',
  'memberLogin.badge',
  'memberLogin.lead',
] as const;

/** meta.strings に載せない製品共有文言の例（3c は t('ui.*')） */
export { THEME_IMPORT_PRODUCT_UI_STRING_HINTS } from './theme-import-product-ui';

import { THEME_IMPORT_PRODUCT_UI_STRING_HINTS } from './theme-import-product-ui';

/** MCP カタログに載せる i18n-key 契約 */
export type ThemeI18nKeyCatalog = {
  attr: typeof THEME_I18N_KEY_ATTR;
  description: string;
  keyPattern: string;
  examples: readonly string[];
  productUiHints: readonly string[];
  manifestField: 'strings';
};

/**
 * MCP 向け i18n-key カタログを返す
 */
export function buildThemeI18nKeyCatalog(): ThemeI18nKeyCatalog {
  return {
    attr: THEME_I18N_KEY_ATTR,
    description:
      '短いテーマ固有文言。値は manifest strings のキーと一致させ、convert が theme.i18n.json 参照へ置換する',
    keyPattern:
      'dot 区切り（例: memberLogin.lead）。manifest.strings に同キーを載せる（locale は任意。配線必須）',
    examples: THEME_I18N_KEY_EXAMPLES,
    productUiHints: THEME_IMPORT_PRODUCT_UI_STRING_HINTS,
    manifestField: 'strings',
  };
}
