import { AdminPanel } from '@/components/admin/ui';
import { useAdminI18n } from '@/hooks/useAdminI18n';
import type { AdminTranslateFn } from '@/lib/adminI18nHelpers';
import { groupRbacPermissionsByParent } from '@/modules/rbac/groupRbacPermissionsByParent';
import {
  permissionDescription,
  permissionLabel,
} from '@/modules/rbac/rbacPermissionLabel';
import type { RbacPermission } from '@/modules/rbac/types';

/**
 * 権限 1 件の説明行
 *
 * @param permission 権限マスタ
 * @param t 管理 UI 翻訳
 */
function PermissionGuideItem({
  permission,
  t,
}: {
  permission: RbacPermission;
  t: AdminTranslateFn;
}) {
  const label = permissionLabel(t, permission);
  const description = permissionDescription(t, permission);

  return (
    <li className='min-w-0'>
      <p className='font-medium text-slate-900'>{label}</p>
      {description !== '' && (
        <p className='mt-0.5 text-slate-600'>{description}</p>
      )}
    </li>
  );
}

/** 権限マスタの説明一覧（アコーディオン・親ぶら下がり） */
export function RbacPermissionGuide({
  permissions,
}: {
  permissions: RbacPermission[];
}) {
  const { t } = useAdminI18n();

  if (permissions.length === 0) {
    return null;
  }

  const { groups, orphans } = groupRbacPermissionsByParent(permissions);

  return (
    <AdminPanel>
      <details className='group'>
        <summary className='flex min-h-10 cursor-pointer list-none items-center justify-between gap-3 rounded text-left outline-none marker:content-none [&::-webkit-details-marker]:hidden focus-visible:ring-2 focus-visible:ring-slate-400'>
          <span className='min-w-0 text-base font-semibold text-slate-900'>
            {t('ui.rbac.permissionGuideTitle')}
          </span>
          <span
            aria-hidden
            className='shrink-0 text-slate-500 transition-transform group-open:rotate-180'
          >
            ▾
          </span>
        </summary>
        <div className='mt-3 space-y-3 border-t border-slate-200 pt-3'>
          <p className='text-sm text-slate-500'>
            {t('ui.rbac.permissionGuideIntro')}
          </p>
          <ul className='space-y-4 text-sm'>
            {groups.map(({ parent, children }) => {
              const parentDescription = permissionDescription(t, parent);

              return (
                <li key={parent.id} className='min-w-0 space-y-2'>
                  <div>
                    <p className='font-medium text-slate-900'>
                      {permissionLabel(t, parent)}
                    </p>
                    {parentDescription !== '' && (
                      <p className='mt-0.5 text-slate-600'>
                        {parentDescription}
                      </p>
                    )}
                  </div>
                  {children.length > 0 && (
                    <ul className='ms-3 space-y-2 border-l border-slate-200 ps-3 sm:ms-4 sm:ps-4'>
                      {children.map((child) => (
                        <PermissionGuideItem
                          key={child.id}
                          permission={child}
                          t={t}
                        />
                      ))}
                    </ul>
                  )}
                </li>
              );
            })}
            {orphans.map((perm) => (
              <PermissionGuideItem key={perm.id} permission={perm} t={t} />
            ))}
          </ul>
        </div>
      </details>
    </AdminPanel>
  );
}
