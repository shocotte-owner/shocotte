import { getApiErrorState } from '@/hooks/useAdminList';
import { fetchAdminModules, upsertAdminModuleRow } from '@/lib/adminModules';
import type { AdminModuleWire } from '@/lib/types';
import { useCallback, useEffect, useState } from 'react';

/** モジュール一覧の読み込み状態 */
export function useAdminModulesList(t: (key: string) => string) {
  const [rows, setRows] = useState<AdminModuleWire[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const parseError = useCallback(
    (err: unknown) => getApiErrorState(err, t),
    [t],
  );

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      setRows(await fetchAdminModules());
    } catch (err) {
      setLoadError(parseError(err).banner);
    } finally {
      setLoading(false);
    }
  }, [parseError]);

  useEffect(() => {
    void load();
  }, [load]);

  const applyModule = useCallback((entry: AdminModuleWire) => {
    setRows((current) => upsertAdminModuleRow(current, entry));
  }, []);

  return {
    rows,
    loading,
    loadError,
    applyModule,
    parseError,
  };
}
