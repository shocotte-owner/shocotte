import { useAdminI18n } from '@/hooks/useAdminI18n';
import { useAdminModuleConfirm } from '@/hooks/useAdminModuleConfirm';
import { useAdminModulesActions } from '@/hooks/useAdminModulesActions';
import { useAdminModulesList } from '@/hooks/useAdminModulesList';
import { useState } from 'react';

/** モジュール管理画面の状態とハンドラ */
export function useAdminModulesPage() {
  const { t, reloadTranslations } = useAdminI18n();
  const [banner, setBanner] = useState<string | null>(null);
  const list = useAdminModulesList(t);
  const confirm = useAdminModuleConfirm({
    t,
    applyModule: list.applyModule,
    parseError: list.parseError,
    setBanner,
  });
  const actions = useAdminModulesActions({
    t,
    applyModule: list.applyModule,
    parseError: list.parseError,
    setBanner,
    requestInstallAfterUpload: confirm.requestInstallAfterUpload,
    reloadTranslations,
  });

  return {
    t,
    rows: list.rows,
    loading: list.loading,
    loadError: list.loadError,
    banner,
    ...actions,
    confirm: confirm.confirm,
    confirmBusy: confirm.confirmBusy,
    onConfirmDialog: confirm.onConfirmDialog,
    cancelConfirm: confirm.cancelConfirm,
    requestDisable: confirm.requestDisable,
    requestUninstall: confirm.requestUninstall,
  };
}
