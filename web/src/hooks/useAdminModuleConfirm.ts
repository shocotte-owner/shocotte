import { storeAdminFlash } from '@/lib/adminFlash';
import {
  disableAdminModule,
  installAdminModule,
  uninstallAdminModule,
} from '@/lib/adminModules';
import type { AdminModuleWire } from '@/lib/types';
import { useRouter } from 'next/navigation';
import { useCallback, useState } from 'react';
import { match } from 'ts-pattern';

/** 確認ダイアログの種別 */
export type ModuleConfirmKind = 'installAfterUpload' | 'disable' | 'uninstall';

/** 確認ダイアログの待機状態 */
export interface ModuleConfirmState {
  kind: ModuleConfirmKind;
  key: string;
}

/** 確認ダイアログの依存 */
interface ModuleConfirmDeps {
  t: (key: string) => string;
  applyModule: (entry: AdminModuleWire) => void;
  parseError: (err: unknown) => { banner: string };
  setBanner: (message: string | null) => void;
}

/** モジュール操作の確認ダイアログ */
export function useAdminModuleConfirm(deps: ModuleConfirmDeps) {
  const { t, applyModule, parseError, setBanner } = deps;
  const router = useRouter();
  const [confirm, setConfirm] = useState<ModuleConfirmState | null>(null);
  const [confirmBusy, setConfirmBusy] = useState(false);

  const onConfirmDialog = useCallback(async () => {
    if (!confirm) {
      return;
    }

    setConfirmBusy(true);
    setBanner(null);

    try {
      await match(confirm.kind)
        .with('installAfterUpload', async () => {
          const entry = await installAdminModule(confirm.key);
          applyModule(entry);
          storeAdminFlash(t('ui.flash.moduleInstalled'));
        })
        .with('disable', async () => {
          const entry = await disableAdminModule(confirm.key);
          applyModule(entry);
          storeAdminFlash(t('ui.flash.moduleDisabled'));
          router.refresh();
        })
        .with('uninstall', async () => {
          const entry = await uninstallAdminModule(confirm.key);
          applyModule(entry);
          storeAdminFlash(t('ui.flash.moduleUninstalled'));
          router.refresh();
        })
        .exhaustive();
      setConfirm(null);
    } catch (err) {
      setBanner(parseError(err).banner);
    } finally {
      setConfirmBusy(false);
    }
  }, [applyModule, confirm, parseError, router, setBanner, t]);

  const cancelConfirm = useCallback(() => {
    if (!confirmBusy) {
      setConfirm(null);
    }
  }, [confirmBusy]);

  /** 無効化確認を開く */
  const requestDisable = useCallback((key: string) => {
    setConfirm({ kind: 'disable', key });
  }, []);

  /** アンインストール確認を開く */
  const requestUninstall = useCallback((key: string) => {
    setConfirm({ kind: 'uninstall', key });
  }, []);

  /** アップロード後のインストール確認を開く */
  const requestInstallAfterUpload = useCallback((key: string) => {
    setConfirm({ kind: 'installAfterUpload', key });
  }, []);

  return {
    confirm,
    confirmBusy,
    onConfirmDialog,
    cancelConfirm,
    requestDisable,
    requestUninstall,
    requestInstallAfterUpload,
  };
}
