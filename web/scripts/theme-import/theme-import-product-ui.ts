/**
 * テーマ取込 lint / convert 対象の製品 t() キー（3c）
 *
 * 表示文言は ja 辞書から解決する。TS に日本語リテラルを直書きしない
 */
import { resolvePublicBundledTranslations } from '@/lib/publicI18nBundled';
import { translatePublic } from '@/lib/publicI18nHelpers';

/** 部品 HTML 直書き lint / convert 対象の製品 t() キー */
export const THEME_IMPORT_PRODUCT_UI_PUBLIC_KEYS = [
  'ui.articles.listTitle',
  'ui.articles.readMore',
  'ui.articles.viewAll',
  'ui.common.submit',
  'ui.member.nav.login',
  'ui.member.nav.register',
] as const;

/**
 * EC view 部品の見出し・リード・戻りリンク（hideChrome で製品見出しが出ない分）
 *
 * グローバルな製品キーワード検査には混ぜない（短い語の部分一致で他部品を落とさない）
 */
export const THEME_IMPORT_EC_VIEW_CHROME_PUBLIC_KEYS = [
  'ui.ec.backToCatalog',
  'ui.ec.cartTitle',
  'ui.ec.backToCart',
  'ui.ec.editShippingProfile',
  'ui.ec.checkoutTitle',
  'ui.ec.checkoutPlaceLead',
  'ui.ec.orderCompleteTitle',
  'ui.ec.orderCompleteLead',
  'ui.ec.orderHistoryTitle',
  'ui.ec.orderHistoryLead',
  'ui.ec.backToShop',
  'ui.ec.orderDetailTitle',
  'ui.ec.backToOrderHistory',
] as const;

/** 部品 HTML lint / convert 対象の製品 t() キー型 */
export type ThemeImportProductUiPublicKey =
  (typeof THEME_IMPORT_PRODUCT_UI_PUBLIC_KEYS)[number];

/** 主言語文言 → 製品 t() キー */
export type ThemeImportProductUiToPublicKeyMap = Record<string, string>;

/**
 * 製品 t() キーごとの主言語別表記（辞書値以外で lint / convert が受理する文言）
 *
 * 値は Unicode エスケープのみ（IDE の非 ASCII 警告回避。意味は JSDoc 例参照）
 */
const THEME_IMPORT_PRODUCT_UI_KEY_EXTRA_TEXTS: Partial<
  Record<ThemeImportProductUiPublicKey, readonly string[]>
> = {
  'ui.common.submit': ['\u9001\u4fe1\u3059\u308b'],
};

/**
 * 公開 t() キーを主言語文言へ写す
 *
 * @param keys 製品 t() キー
 */
function buildPublicKeyTextMap(
  keys: readonly string[],
): ThemeImportProductUiToPublicKeyMap {
  const ja = resolvePublicBundledTranslations('ja');
  const toPublicKey: ThemeImportProductUiToPublicKeyMap = {};

  for (const publicKey of keys) {
    toPublicKey[translatePublic(ja, publicKey)] = publicKey;
  }

  return toPublicKey;
}

/** ja 辞書から製品 UI 文言マップを組み立てる */
function buildThemeImportProductUiMaps(): {
  toPublicKey: ThemeImportProductUiToPublicKeyMap;
  hints: readonly string[];
} {
  const toPublicKey = buildPublicKeyTextMap(
    THEME_IMPORT_PRODUCT_UI_PUBLIC_KEYS,
  );
  const hints = Object.keys(toPublicKey);

  for (const publicKey of THEME_IMPORT_PRODUCT_UI_PUBLIC_KEYS) {
    const extras = THEME_IMPORT_PRODUCT_UI_KEY_EXTRA_TEXTS[publicKey];
    if (extras === undefined) {
      continue;
    }

    for (const extra of extras) {
      toPublicKey[extra] = publicKey;
      hints.push(extra);
    }
  }

  return { toPublicKey, hints };
}

const themeImportProductUiMaps = buildThemeImportProductUiMaps();

/** 主言語（ja）製品 UI 文言 → 製品 t() キー */
export const THEME_IMPORT_PRODUCT_UI_TO_PUBLIC_KEY =
  themeImportProductUiMaps.toPublicKey;

/** MCP / lint 向けの主言語製品 UI 文言一覧 */
export const THEME_IMPORT_PRODUCT_UI_STRING_HINTS =
  themeImportProductUiMaps.hints;

/** EC view クロームの主言語文言 → 製品 t() キー */
export const THEME_IMPORT_EC_VIEW_CHROME_TO_PUBLIC_KEY = buildPublicKeyTextMap(
  THEME_IMPORT_EC_VIEW_CHROME_PUBLIC_KEYS,
);

/** EC view クロームの主言語文言一覧 */
export const THEME_IMPORT_EC_VIEW_CHROME_STRING_HINTS = Object.keys(
  THEME_IMPORT_EC_VIEW_CHROME_TO_PUBLIC_KEY,
);

/**
 * 製品共有文言の完全一致を JSX 式へ写す
 *
 * @param trimmed トリム済みテキスト
 */
export function themeImportProductUiJsxExpression(
  trimmed: string,
): string | null {
  const key =
    THEME_IMPORT_PRODUCT_UI_TO_PUBLIC_KEY[trimmed] ??
    THEME_IMPORT_EC_VIEW_CHROME_TO_PUBLIC_KEY[trimmed];
  if (key === undefined) {
    return null;
  }

  return `{t('${key}')}`;
}

/**
 * 文言が製品 UI ヒント（主言語）と一致するか
 *
 * @param text 検査対象
 */
export function isThemeImportProductUiHintText(text: string): boolean {
  return THEME_IMPORT_PRODUCT_UI_STRING_HINTS.includes(text);
}

/**
 * EC view クロームの主言語文言と完全一致するか
 *
 * @param text 検査対象
 */
export function isThemeImportEcViewChromeHintText(text: string): boolean {
  return THEME_IMPORT_EC_VIEW_CHROME_STRING_HINTS.includes(text);
}
