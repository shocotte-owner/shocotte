import type { SiteInitializeBackup } from '@/components/admin/SiteInitializeBackupList';
import { useAdminI18n } from '@/hooks/useAdminI18n';
import { getApiErrorState } from '@/hooks/useAdminList';
import { adminHref, fetchAdminBasePath } from '@/lib/adminPath';
import { apiGet, apiMutate, logout } from '@/lib/browserClient';
import { ensureCsrf } from '@/lib/browserClient/http';
import { useCallback, useEffect, useState, useTransition } from 'react';

/**
 * サイト初期化画面の状態・API 操作
 */
export function useSiteInitializePage() {
  const { t } = useAdminI18n();
  const [confirmed, setConfirmed] = useState(false);
  const [backup, setBackup] = useState(true);
  const [backups, setBackups] = useState<SiteInitializeBackup[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [downloading, setDownloading] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const loadBackups = useCallback(async () => {
    setLoadError(null);
    try {
      setBackups(
        await apiGet<SiteInitializeBackup[]>(
          '/admin/settings/initialize/backups',
        ),
      );
    } catch (err) {
      setLoadError(
        err instanceof Error ? err.message : t('ui.errors.loadFailed'),
      );
    }
  }, [t]);

  useEffect(() => {
    void loadBackups();
  }, [loadBackups]);

  /** zip を認証付きで取得して保存する */
  async function downloadBackup(filename: string) {
    setDownloading(filename);
    setActionError(null);
    try {
      await ensureCsrf();
      const res = await fetch(
        `/api/admin/settings/initialize/backups/${encodeURIComponent(filename)}`,
        { credentials: 'include' },
      );
      if (!res.ok) {
        setActionError(t('ui.errors.processFailed'));
        return;
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = filename;
      anchor.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : t('ui.errors.processFailed'),
      );
    } finally {
      setDownloading(null);
    }
  }

  /** 初期化を実行し、完了後にログイン画面へ移る */
  function runInitialize() {
    if (!confirmed || pending) {
      return;
    }
    setActionError(null);
    startTransition(async () => {
      try {
        await apiMutate<{
          ok: boolean;
          backup: SiteInitializeBackup | null;
        }>('POST', '/admin/settings/initialize', {
          confirm: true,
          backup,
        });
        await logout();
        window.alert(t('ui.settings.initialize.doneRedirect'));
        window.location.assign(
          adminHref('/admin/login', await fetchAdminBasePath()),
        );
      } catch (err) {
        const state = getApiErrorState(err, t);
        setActionError(state.banner || t('ui.errors.processFailed'));
      }
    });
  }

  return {
    t,
    confirmed,
    setConfirmed,
    backup,
    setBackup,
    backups,
    loadError,
    actionError,
    downloading,
    pending,
    downloadBackup,
    runInitialize,
  };
}
