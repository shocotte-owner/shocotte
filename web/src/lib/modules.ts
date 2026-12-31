import { cache } from 'react';
import { coreFetch } from './api';

export { isModuleEnabled } from '@/modules/keys';
export type { ModuleKey } from '@/modules/keys';

/** GET /api/public/modules の Wire 形 */
export interface EnabledModulesResponse {
  modules: string[];
}

/**
 * 有効モジュール一覧をサーバ側で取得（layout 内は cache で dedupe）
 */
export const fetchEnabledModules = cache(async (): Promise<string[]> => {
  try {
    const data = await coreFetch<EnabledModulesResponse>('/public/modules');

    return data.modules ?? [];
  } catch {
    return [];
  }
});
