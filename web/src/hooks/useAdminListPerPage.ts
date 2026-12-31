'use client';

import { useAdminI18n } from '@/hooks/useAdminI18n';
import {
  isAdminListPerPage,
  readAdminListPerPage,
  writeAdminListPerPage,
  type AdminListPerPageOption,
  type AdminListPerPageScope,
} from '@/lib/adminListPerPageCookie';
import { useCallback, useEffect, useState } from 'react';

/** 管理一覧の表示件数 state（一覧スコープごとに cookie 同期） */
export function useAdminListPerPage(scope: AdminListPerPageScope) {
  const { listPerPageAllowed, listPerPageDefault, listPerPageReady } =
    useAdminI18n();
  const [perPage, setPerPageState] =
    useState<AdminListPerPageOption>(listPerPageDefault);
  /** cookie から読み込むまで ready を遅らせ、既定件数での先行 fetch を防ぐ */
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    if (!listPerPageReady) {
      setHydrated(false);
      return;
    }

    setPerPageState(
      readAdminListPerPage(scope, listPerPageAllowed, listPerPageDefault),
    );
    setHydrated(true);
  }, [scope, listPerPageReady, listPerPageAllowed, listPerPageDefault]);

  /** 表示件数を変更して cookie に保存 */
  const setPerPage = useCallback(
    (next: AdminListPerPageOption) => {
      if (!listPerPageReady || !isAdminListPerPage(next, listPerPageAllowed)) {
        return;
      }

      writeAdminListPerPage(scope, next);
      setPerPageState(next);
    },
    [listPerPageAllowed, listPerPageReady, scope],
  );

  const resolvedPerPage =
    listPerPageReady &&
    hydrated &&
    isAdminListPerPage(perPage, listPerPageAllowed)
      ? perPage
      : listPerPageDefault;

  return {
    perPage: resolvedPerPage,
    setPerPage,
    ready: listPerPageReady && hydrated,
  };
}
