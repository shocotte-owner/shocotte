import { groupRbacPermissionsByParent } from '@/modules/rbac/groupRbacPermissionsByParent';
import { RbacPermissionCheckbox } from '@/modules/rbac/RbacPermissionCheckbox';
import type { RbacPermission } from '@/modules/rbac/types';

/** 作成フォーム用の初期権限チェック一覧（親ぶら下がり） */
export function RbacCreatePermissionPicker({
  permissions,
  selectedIds,
  busy,
  onToggle,
}: {
  permissions: RbacPermission[];
  selectedIds: number[];
  busy: boolean;
  onToggle: (permId: number) => void;
}) {
  if (permissions.length === 0) {
    return null;
  }

  const { groups, orphans } = groupRbacPermissionsByParent(permissions);

  return (
    <div className='space-y-3'>
      {groups.map(({ parent, children }) => (
        <div key={parent.id} className='space-y-2'>
          <div className='flex flex-wrap gap-2 text-sm sm:gap-3'>
            <RbacPermissionCheckbox
              permission={parent}
              inputId={`rbac-create-perm-${parent.id}`}
              checked={selectedIds.includes(parent.id)}
              disabled={busy}
              onToggle={onToggle}
            />
          </div>
          {children.length > 0 && (
            <div className='ms-3 flex flex-wrap gap-2 border-l border-slate-200 ps-3 text-sm sm:ms-4 sm:gap-3 sm:ps-4'>
              {children.map((child) => (
                <RbacPermissionCheckbox
                  key={child.id}
                  permission={child}
                  inputId={`rbac-create-perm-${child.id}`}
                  checked={selectedIds.includes(child.id)}
                  disabled={busy}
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
              inputId={`rbac-create-perm-${perm.id}`}
              checked={selectedIds.includes(perm.id)}
              disabled={busy}
              onToggle={onToggle}
            />
          ))}
        </div>
      )}
    </div>
  );
}
