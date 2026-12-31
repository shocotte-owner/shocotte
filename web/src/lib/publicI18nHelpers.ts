import { interpolateTranslation } from '@/lib/adminI18nHelpers';

/** 公開 UI 翻訳関数 */
export type PublicTranslateFn = (
  key: string,
  params?: Record<string, string | number>,
) => string;

/** ネスト key（ui.member.loginDisabled）で辞書を参照 */
export function translatePublic(
  translations: Record<string, unknown>,
  key: string,
  params?: Record<string, string | number>,
): string {
  const parts = key.split('.');
  let cur: unknown = translations;

  for (const part of parts) {
    if (cur === null || typeof cur !== 'object' || !(part in cur)) {
      return key;
    }
    cur = (cur as Record<string, unknown>)[part];
  }

  const resolved = typeof cur === 'string' ? cur : key;

  return interpolateTranslation(resolved, params);
}

/** 辞書から翻訳関数を生成 */
export function makePublicTranslate(
  translations: Record<string, unknown>,
): PublicTranslateFn {
  return (key, params) => translatePublic(translations, key, params);
}
