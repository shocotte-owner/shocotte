import type { AdminTranslateFn } from '@/lib/adminI18nHelpers';
import type { AdminModuleWire } from '@/lib/types';

/** モジュール行のアクション可否 */
export interface AdminModuleActionFlags {
  canInstall: boolean;
  canEnable: boolean;
  canDisable: boolean;
  canUninstall: boolean;
}

/** モジュールの状態ラベル */
export function adminModuleStatusLabel(
  entry: AdminModuleWire,
  t: AdminTranslateFn,
): string {
  if (entry.enabled) {
    return t('ui.modules.statusEnabled');
  }

  if (entry.installed) {
    return t('ui.modules.statusInstalled');
  }

  return t('ui.modules.statusNotInstalled');
}

/** モジュール行のアクション可否を解決する */
export function adminModuleActionFlags(
  entry: AdminModuleWire,
): AdminModuleActionFlags {
  return {
    canInstall: !entry.installed && entry.archivePath !== null,
    canEnable: entry.installed && !entry.enabled,
    canDisable: entry.enabled,
    canUninstall: entry.installed && !entry.enabled,
  };
}
