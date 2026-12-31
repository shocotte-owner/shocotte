import { enableAdminModule, installAdminModule } from '@/lib/adminModules';
import { runAdminModuleLifecycle } from '@/lib/runAdminModuleLifecycle';
import { runAdminModuleUpload } from '@/lib/runAdminModuleUpload';
import type { AdminModuleWire } from '@/lib/types';
import { useRouter } from 'next/navigation';
import { useCallback, useRef, useState } from 'react';

/** モジュール操作ハンドラの依存 */
interface AdminModulesActionsDeps {
  t: (key: string) => string;
  applyModule: (entry: AdminModuleWire) => void;
  parseError: (err: unknown) => { banner: string };
  setBanner: (message: string | null) => void;
  requestInstallAfterUpload: (key: string) => void;
  reloadTranslations: () => Promise<void>;
}

/** モジュール upload と即時ライフサイクル操作 */
export function useAdminModulesActions(deps: AdminModulesActionsDeps) {
  const {
    t,
    applyModule,
    parseError,
    setBanner,
    requestInstallAfterUpload,
    reloadTranslations,
  } = deps;
  const router = useRouter();
  const uploadInputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [actionBusyKey, setActionBusyKey] = useState<string | null>(null);

  /** layout を再取得する */
  const refreshShell = useCallback(() => {
    router.refresh();
  }, [router]);

  const runLifecycle = useCallback(
    async (
      key: string,
      action: () => Promise<AdminModuleWire>,
      flashKey: string,
      refreshAdminShell: boolean,
    ) => {
      setBanner(null);
      setActionBusyKey(key);
      try {
        await runAdminModuleLifecycle({
          action,
          flash: t(flashKey),
          refreshAdminShell,
          applyModule,
          reloadTranslations,
          refreshShell,
        });
      } catch (err) {
        setBanner(parseError(err).banner);
      } finally {
        setActionBusyKey(null);
      }
    },
    [applyModule, parseError, reloadTranslations, refreshShell, setBanner, t],
  );

  const onUploadSelect = useCallback(
    async (file: File) => {
      setUploading(true);
      setBanner(null);
      try {
        await runAdminModuleUpload({
          file,
          t,
          applyModule,
          requestInstallAfterUpload,
        });
      } catch (err) {
        setBanner(parseError(err).banner);
      } finally {
        setUploading(false);
        if (uploadInputRef.current) {
          uploadInputRef.current.value = '';
        }
      }
    },
    [applyModule, parseError, requestInstallAfterUpload, setBanner, t],
  );

  /** モジュールをインストールする */
  const installModule = useCallback(
    (key: string) => {
      void runLifecycle(
        key,
        () => installAdminModule(key),
        'ui.flash.moduleInstalled',
        false,
      );
    },
    [runLifecycle],
  );

  /** モジュールを有効化する（辞書再取得＋ layout refresh） */
  const enableModule = useCallback(
    (key: string) => {
      void runLifecycle(
        key,
        () => enableAdminModule(key),
        'ui.flash.moduleEnabled',
        true,
      );
    },
    [runLifecycle],
  );

  return {
    uploadInputRef,
    uploading,
    actionBusyKey,
    onUploadSelect,
    installModule,
    enableModule,
  };
}
