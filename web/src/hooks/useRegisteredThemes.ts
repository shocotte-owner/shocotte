import { useAdminI18n } from '@/hooks/useAdminI18n';
import { getApiErrorState } from '@/hooks/useAdminList';
import {
  fetchRegisteredThemes,
  type RegisteredTheme,
} from '@/lib/registeredThemesApi';
import { useCallback, useEffect, useState } from 'react';

/** 登録済みテーマ一覧の取得状態 */
export function useRegisteredThemes(enabled = true) {
  const { t } = useAdminI18n();
  const [themes, setThemes] = useState<RegisteredTheme[]>([]);
  const [loading, setLoading] = useState(enabled);
  const [error, setError] = useState<string | null>(null);

  const refetch = useCallback(
    async (options?: { silent?: boolean }) => {
      if (!enabled) {
        return;
      }

      if (!options?.silent) {
        setLoading(true);
      }
      setError(null);

      try {
        const nextThemes = await fetchRegisteredThemes();
        setThemes(nextThemes);
      } catch (err) {
        const state = getApiErrorState(err, t);
        setThemes([]);
        setError(state.banner || t('ui.settings.themeRegistered.loadFailed'));
      } finally {
        if (!options?.silent) {
          setLoading(false);
        }
      }
    },
    [enabled, t],
  );

  useEffect(() => {
    void refetch();
  }, [refetch]);

  return {
    themes,
    loading,
    error,
    refetch,
  };
}
