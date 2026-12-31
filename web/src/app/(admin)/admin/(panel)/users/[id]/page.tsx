'use client';

import { AdminAlertBanner } from '@/components/admin/AdminAlertBanner';
import { AdminLoading } from '@/components/admin/ui';
import { useAdminI18n } from '@/hooks/useAdminI18n';
import type { UserRow } from '@/hooks/useUsersPageState';
import { apiGet } from '@/lib/browserClient';
import { use, useEffect, useState } from 'react';
import { UserEditClient } from './UserEditClient';

/** ユーザー編集ページ（データ取得） */
export default function AdminUsersEditRoute({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const { t } = useAdminI18n();
  const [user, setUser] = useState<UserRow | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    setLoadError(null);
    setUser(null);
    apiGet<UserRow>(`/admin/users/${id}`)
      .then(setUser)
      .catch((err) => {
        setLoadError(
          err instanceof Error ? err.message : t('ui.errors.loadFailed'),
        );
      });
  }, [id, t]);

  if (loadError) {
    return <AdminAlertBanner tone='error' message={loadError} />;
  }

  if (!user) {
    return <AdminLoading label={t('ui.common.loading')} />;
  }

  return <UserEditClient user={user} />;
}
