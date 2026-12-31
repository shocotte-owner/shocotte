import type { ThemeImportStrings } from '@/lib/themeImportManifest';

/** themes/{slug}/theme.i18n.json の形状（manifest strings と同型） */
export type ThemeI18nDictionary = ThemeImportStrings;

/** テーマ文言解決の locale コンテキスト */
export type ThemeI18nResolveContext = {
  locale: string;
  fallbackLocale: string;
  i18nEnabled: boolean;
  primaryLocale: string;
};

/** テーマ固有文言の翻訳関数 */
export type ThemeI18nTranslateFn = (key: string) => string;
