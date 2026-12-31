import { usePublicI18n } from '@/hooks/usePublicI18n';
import { fetchPublicSettings } from '@/lib/browserClient';
import type { PublicSettingsLoadStatus } from '@/lib/publicSettingsLoadStatus';
import type { SiteSettings } from '@/lib/siteSettingsShared';
import { useCallback, useEffect, useState } from 'react';

/**
 * 公開設定を読み、失敗したら error にする
 *
 * 訪問者 locale 変更時は Cookie 更新後に再取得する
 */
export function usePublicSettingsLoad(): {
  status: PublicSettingsLoadStatus;
  retry: () => void;
} {
  const { locale } = usePublicI18n();
  const [status, setStatus] = useState<PublicSettingsLoadStatus>({
    kind: 'loading',
  });

  const load = useCallback((): void => {
    setStatus({ kind: 'loading' });
    void fetchPublicSettings()
      .then((raw) => {
        setStatus({ kind: 'ready', settings: raw as SiteSettings });
      })
      .catch(() => {
        setStatus({ kind: 'error' });
      });
  }, []);

  useEffect(() => {
    load();
  }, [load, locale]);

  return { status, retry: load };
}
