'use client';

import { AdminAlertBanner } from '@/components/admin/AdminAlertBanner';
import {
  AdminEmpty,
  AdminLoading,
  AdminPageSection,
} from '@/components/admin/ui';
import { useAdminI18n } from '@/hooks/useAdminI18n';
import { getApiErrorState } from '@/hooks/useAdminList';
import { apiGet } from '@/lib/browserClient';
import { RbacPermissionGuide } from '@/modules/rbac/RbacPermissionGuide';
import { RbacRoleCreateForm } from '@/modules/rbac/RbacRoleCreateForm';
import { RbacRolePanel } from '@/modules/rbac/RbacRolePanel';
import { isRbacUiRole } from '@/modules/rbac/rbacRoleUi';
import type { RbacPermission, RbacRole } from '@/modules/rbac/types';
import { useCallback, useEffect, useState } from 'react';

/** ロール一覧・作成・権限・カスタム削除 */
export function RbacPageClient() {
  const { t } = useAdminI18n();
  const [roles, setRoles] = useState<RbacRole[]>([]);
  const [permissions, setPermissions] = useState<RbacPermission[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  /** ロールと権限の一覧を取得する */
  const load = useCallback(async () => {
    try {
      const [r, p] = await Promise.all([
        apiGet<RbacRole[]>('/admin/rbac/roles'),
        apiGet<RbacPermission[]>('/admin/rbac/permissions'),
      ]);
      setRoles(r.filter(isRbacUiRole));
      setPermissions(p);
      setError(null);
    } catch (e) {
      setError(getApiErrorState(e, t).banner);
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    void load();
  }, [load]);

  if (loading) {
    return <AdminLoading label={t('ui.common.loading')} />;
  }

  if (error !== null && roles.length === 0 && permissions.length === 0) {
    return (
      <AdminPageSection>
        <AdminAlertBanner tone='error' message={error} />
      </AdminPageSection>
    );
  }

  return (
    <AdminPageSection>
      <div className='space-y-4'>
        {error !== null && <AdminAlertBanner tone='error' message={error} />}
        <RbacRoleCreateForm
          permissions={permissions}
          onCreated={load}
          onError={setError}
        />
        <RbacPermissionGuide permissions={permissions} />
        {roles.length === 0 ? (
          <AdminEmpty message={t('ui.common.none')} />
        ) : (
          roles.map((role) => (
            <RbacRolePanel
              key={role.id}
              role={role}
              permissions={permissions}
              onChanged={load}
              onError={setError}
            />
          ))
        )}
      </div>
    </AdminPageSection>
  );
}
