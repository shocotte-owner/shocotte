import type { SettingRow } from '@/components/admin/BasicSiteSettingFields';
import { useAdminI18n } from '@/hooks/useAdminI18n';
import { apiGet } from '@/lib/browserClient';
import { useCallback, useEffect, useState } from 'react';

/**
 * 管理画面サイト設定行の load / 更新（複数設定フォームで共有）
 */
export function useAdminSettingsRows({
  onMutate,
  path = '/admin/settings',
}: {
  /** set 実行時に呼ぶ（保存エラー等のクリア） */
  onMutate?: () => void;
  /** 設定一覧・保存先 API（TOP は /admin/top-settings） */
  path?: string;
} = {}) {
  const { t } = useAdminI18n();
  const [rows, setRows] = useState<SettingRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [contentRevision, setContentRevision] = useState(0);

  /** 設定一覧を取得 */
  const load = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      setRows(await apiGet<SettingRow[]>(path));
      setContentRevision((n) => n + 1);
    } catch (err) {
      setLoadError(
        err instanceof Error ? err.message : t('ui.errors.loadFailed'),
      );
    } finally {
      setLoading(false);
    }
  }, [path, t]);

  useEffect(() => {
    void load();
  }, [load]);

  /** 設定値を更新（未存在キーは追加） */
  function set(key: string, value: string) {
    setRows((prev) => {
      const exists = prev.some((row) => row.key === key);
      if (exists) {
        return prev.map((row) => (row.key === key ? { ...row, value } : row));
      }

      return [
        ...prev,
        {
          key,
          value,
          publicVisible: true,
          type: 'text' as const,
        },
      ].sort((a, b) => a.key.localeCompare(b.key));
    });
    onMutate?.();
  }

  return {
    rows,
    loading,
    loadError,
    contentRevision,
    load,
    set,
  };
}
