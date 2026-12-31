import { useAdminI18n } from '@/hooks/useAdminI18n';
import { groupRbacPermissionsByParent } from '@/modules/rbac/groupRbacPermissionsByParent';
import { RbacPermissionCheckbox } from '@/modules/rbac/RbacPermissionCheckbox';
import type { RbacPermission, RbacRole } from '@/modules/rbac/types';

/** ロールへの権限チェック一覧（親ぶら下がり・読取専用可） */
export function RbacRolePermissionMatrix({
  role,
  permissions,
  editable,
  busy,
  onToggle,
}: {
  role: RbacRole;
  permissions: RbacPermission[];
  editable: boolean;
  busy: boolean;
  onToggle: (permId: number) => void;
}) {
  const { t } = useAdminI18n();
  const { groups, orphans } = groupRbacPermissionsByParent(permissions);
  const disabled = !editable || busy;

  return (
    <div className='space-y-2'>
      <p className='text-sm font-semibold text-slate-900'>
        {t('ui.rbac.permissions')}
      </p>
      {!editable && (
        <p className='text-sm text-slate-500'>
          {t('ui.rbac.adminPermissionsReadOnly')}
        </p>
      )}
      <div className='space-y-3'>
        {groups.map(({ parent, children }) => (
          <div key={parent.id} className='space-y-2'>
            <div className='flex flex-wrap gap-2 text-sm sm:gap-3'>
              <RbacPermissionCheckbox
                permission={parent}
                inputId={`rbac-role-${role.id}-perm-${parent.id}`}
                checked={role.permissions.some((p) => p.id === parent.id)}
                disabled={disabled}
                onToggle={onToggle}
              />
            </div>
            {children.length > 0 && (
              <div className='ms-3 flex flex-wrap gap-2 border-l border-slate-200 ps-3 text-sm sm:ms-4 sm:gap-3 sm:ps-4'>
                {children.map((child) => (
                  <RbacPermissionCheckbox
                    key={child.id}
                    permission={child}
                    inputId={`rbac-role-${role.id}-perm-${child.id}`}
                    checked={role.permissions.some((p) => p.id === child.id)}
                    disabled={disabled}
                    onToggle={onToggle}
                  />
                ))}
              </div>
            )}
          </div>
        ))}
        {orphans.length > 0 && (
          <div className='flex flex-wrap gap-2 text-sm sm:gap-3'>
            {orphans.map((perm) => (
              <RbacPermissionCheckbox
                key={perm.id}
                permission={perm}
                inputId={`rbac-role-${role.id}-perm-${perm.id}`}
                checked={role.permissions.some((p) => p.id === perm.id)}
                disabled={disabled}
                onToggle={onToggle}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
