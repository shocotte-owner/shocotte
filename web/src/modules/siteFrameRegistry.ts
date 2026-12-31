import { isModuleEnabled, type ModuleKey } from '@/modules/keys';
import type { SiteFrameContext } from '@/modules/types';
import { createElement, Fragment, type ComponentType } from 'react';
import { EcSiteFrame } from './ec/EcSiteFrame';

/**
 * 公開ヘッダー注入（管理 nav 用 registry とは分離。client を管理 layout に載せない）
 */
const MODULE_SITE_FRAMES: ReadonlyArray<{
  key: ModuleKey;
  siteFrame: ComponentType;
}> = [{ key: 'ec', siteFrame: EcSiteFrame }];

/**
 * 有効モジュールの公開 site frame を合成する
 *
 * @param enabledModules 有効モジュールキー
 */
export function resolveSiteHeaderExtras(
  enabledModules: readonly string[],
): SiteFrameContext {
  const parts = MODULE_SITE_FRAMES.flatMap((entry) => {
    if (!isModuleEnabled(entry.key, enabledModules)) {
      return [];
    }

    return [createElement(entry.siteFrame, { key: entry.key })];
  });

  return {
    headerExtras:
      parts.length > 0 ? createElement(Fragment, null, ...parts) : null,
  };
}
