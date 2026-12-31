import type { PublicI18nPayload } from '@/lib/publicI18nTypes';
import { themeI18nContextFromPublicPayload } from '@/lib/themeI18nContext';
import { importThemeI18n } from '@/lib/themeI18nLoad';
import { resolveThemeStringFromDictionary } from '@/lib/themeI18nResolve';
import type {
  ThemeI18nResolveContext,
  ThemeI18nTranslateFn,
} from '@/lib/themeI18nTypes';

/**
 * サーバ側でテーマ固有文言の翻訳関数を生成する
 *
 * @param slug テーマ識別子
 * @param payload GET /api/public/i18n
 */
export async function createServerThemeTranslate(
  slug: string,
  payload: PublicI18nPayload,
): Promise<ThemeI18nTranslateFn> {
  const dictionary = await importThemeI18n(slug);
  const context = themeI18nContextFromPublicPayload(payload);

  return (key: string) =>
    resolveThemeStringFromDictionary(dictionary, key, context);
}

/**
 * サーバ側で 1 件のテーマ文言を解決する
 *
 * @param slug テーマ識別子
 * @param key テーマ内キー
 * @param context locale コンテキスト
 */
export async function resolveThemeString(
  slug: string,
  key: string,
  context: ThemeI18nResolveContext,
): Promise<string> {
  const dictionary = await importThemeI18n(slug);

  return resolveThemeStringFromDictionary(dictionary, key, context);
}
