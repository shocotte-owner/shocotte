import { coreFetch } from './api';
import type { SiteSettings } from './siteSettingsShared';

export { settingFlag } from './siteSettingsShared';
export type { SiteSettings } from './siteSettingsShared';

/**
 * 公開サイト設定（public_visible のキーのみ）をサーバ側で取得
 */
export async function fetchSettings(): Promise<SiteSettings> {
  try {
    return await coreFetch<SiteSettings>('/settings');
  } catch {
    return {};
  }
}
