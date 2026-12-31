import { storeAdminFlash } from '@/lib/adminFlash';
import { afterAdminModuleLifecycleSuccess } from '@/lib/afterAdminModuleLifecycleSuccess';
import type { AdminModuleWire } from '@/lib/types';

/**
 * モジュール lifecycle API を実行し、必要なら辞書再取得と shell refresh をする
 *
 * @param options.action API 呼び出し
 * @param options.flash 成功 flash 文言
 * @param options.refreshAdminShell nav／layout 再合成が要るか
 * @param options.applyModule 一覧行へ反映
 * @param options.reloadTranslations 管理辞書の再取得
 * @param options.refreshShell Next router.refresh
 */
export async function runAdminModuleLifecycle(options: {
  action: () => Promise<AdminModuleWire>;
  flash: string;
  refreshAdminShell: boolean;
  applyModule: (entry: AdminModuleWire) => void;
  reloadTranslations: () => Promise<void>;
  refreshShell: () => void;
}): Promise<void> {
  const entry = await options.action();
  options.applyModule(entry);
  storeAdminFlash(options.flash);
  await afterAdminModuleLifecycleSuccess({
    refreshAdminShell: options.refreshAdminShell,
    reloadTranslations: options.reloadTranslations,
    refreshShell: options.refreshShell,
  });
}
