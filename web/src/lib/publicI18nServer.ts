import { coreFetch } from '@/lib/api';
import { resolvePublicBundledTranslations } from '@/lib/publicI18nBundled';
import {
  makePublicTranslate,
  type PublicTranslateFn,
} from '@/lib/publicI18nHelpers';
import type { PublicI18nPayload } from '@/lib/publicI18nTypes';
import { cache } from 'react';

const DEFAULT_PAYLOAD: PublicI18nPayload = {
  locale: 'ja',
  i18nEnabled: false,
  primaryLocale: 'ja',
  fallbackLocale: 'ja',
  availableLocales: [{ code: 'ja', label: '日本語' }],
};

/**
 * 公開 i18n メタをサーバ側で取得（layout 内は cache で dedupe）
 */
export const fetchPublicI18n = cache(async (): Promise<PublicI18nPayload> => {
  try {
    return await coreFetch<PublicI18nPayload>('/public/i18n');
  } catch {
    return DEFAULT_PAYLOAD;
  }
});

/** サーバコンポーネント用の翻訳関数を生成 */
export function createServerPublicTranslate(
  payload: PublicI18nPayload,
): PublicTranslateFn {
  return makePublicTranslate(resolvePublicBundledTranslations(payload.locale));
}
