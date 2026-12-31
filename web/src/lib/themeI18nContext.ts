import type { PublicI18nPayload } from '@/lib/publicI18nTypes';
import type { ThemeI18nResolveContext } from '@/lib/themeI18nTypes';

/**
 * PublicI18nPayload からテーマ文言解決コンテキストを組み立てる
 *
 * @param payload GET /api/public/i18n
 */
export function themeI18nContextFromPublicPayload(
  payload: PublicI18nPayload,
): ThemeI18nResolveContext {
  return {
    locale: payload.locale,
    fallbackLocale: payload.fallbackLocale,
    i18nEnabled: payload.i18nEnabled,
    primaryLocale: payload.primaryLocale,
  };
}
