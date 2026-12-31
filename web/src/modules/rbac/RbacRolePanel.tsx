import { AdminAlertBanner } from '@/components/admin/AdminAlertBanner';
import { AdminPanel } from '@/components/admin/ui';
import { useAdminI18n } from '@/hooks/useAdminI18n';
import { getApiErrorState } from '@/hooks/useAdminList';
import { RbacRoleDeleteControl } from '@/modules/rbac/RbacRoleDeleteControl';
import {
  saveRbacRoleName,
  syncRbacRolePermissions,
} from '@/modules/rbac/rbacRoleMutations';
import { RbacRoleNameEditor } from '@/modules/rbac/RbacRoleNameEditor';
import { RbacRolePanelHeading } from '@/modules/rbac/RbacRolePanelHeading';
import { RbacRolePermissionMatrix } from '@/modules/rbac/RbacRolePermissionMatrix';
import {
  canDeleteRbacRole,
  canEditRbacName,
  canEditRbacPermissions,
} from '@/modules/rbac/rbacRoleUi';
import type { RbacPermission, RbacRole } from '@/modules/rbac/types';
import { useEffect, useState } from 'react';

/** 1 ロール分の表示名・権限マトリクス・カスタム削除 */
export function RbacRolePanel({
  role,
  permissions,
  onChanged,
  onError,
}: {
  role: RbacRole;
  permissions: RbacPermission[];
  onChanged: () => Promise<void>;
  onError: (message: string) => void;
}) {
  const { t } = useAdminI18n();
  const [name, setName] = useState(role.name);
  const [busy, setBusy] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const nameEditable = canEditRbacName(role);
  const permissionsEditable = canEditRbacPermissions(role);
  const deletable = canDeleteRbacRole(role);
  const nameDirty = name.trim() !== role.name;

  useEffect(() => {
    setName(role.name);
  }, [role.id, role.name]);

  /** API 失敗をバナーへ反映する */
  function reportError(e: unknown) {
    const message = getApiErrorState(e, t).banner;
    setLocalError(message);
    onError(message);
  }

  /** 表示名を保存する */
  async function saveName() {
    if (!nameEditable || !nameDirty || busy || name.trim() === '') {
      return;
    }
    setBusy(true);
    setLocalError(null);
    try {
      await saveRbacRoleName(
        role.id,
        name.trim(),
        t('ui.flash.roleNameUpdated'),
      );
      await onChanged();
    } catch (e) {
      reportError(e);
    } finally {
      setBusy(false);
    }
  }

  /** 権限の付け外し */
  async function toggle(permId: number) {
    if (!permissionsEditable || busy) {
      return;
    }
    setBusy(true);
    setLocalError(null);
    try {
      await syncRbacRolePermissions(role, permId, t('ui.flash.roleUpdated'));
      await onChanged();
    } catch (e) {
      reportError(e);
    } finally {
      setBusy(false);
    }
  }

  return (
    <AdminPanel className='space-y-3'>
      <RbacRolePanelHeading role={role} />
      {localError !== null && (
        <AdminAlertBanner tone='error' message={localError} />
      )}
      {nameEditable && (
        <RbacRoleNameEditor
          roleId={role.id}
          name={name}
          busy={busy}
          dirty={nameDirty}
          onChange={setName}
          onSave={() => void saveName()}
        />
      )}
      <RbacRolePermissionMatrix
        role={role}
        permissions={permissions}
        editable={permissionsEditable}
        busy={busy}
        onToggle={(permId) => void toggle(permId)}
      />
      {deletable && (
        <div className='border-t border-slate-200 pt-3'>
          <p className='mb-2 text-sm text-slate-500'>
            {t('ui.rbac.deleteHint')}
          </p>
          <RbacRoleDeleteControl
            role={role}
            disabled={busy}
            onDeleted={onChanged}
            onError={onError}
          />
        </div>
      )}
    </AdminPanel>
  );
}
