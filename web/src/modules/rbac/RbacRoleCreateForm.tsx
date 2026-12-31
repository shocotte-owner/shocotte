import { AdminAlertBanner } from '@/components/admin/AdminAlertBanner';
import {
  AdminButton,
  AdminFieldError,
  AdminInput,
  AdminLabel,
  AdminPanel,
} from '@/components/admin/ui';
import { useAdminI18n } from '@/hooks/useAdminI18n';
import { RbacCreatePermissionPicker } from '@/modules/rbac/RbacCreatePermissionPicker';
import type { RbacPermission } from '@/modules/rbac/types';
import { useRbacRoleCreateForm } from '@/modules/rbac/useRbacRoleCreateForm';

/** カスタムロール新規作成フォーム */
export function RbacRoleCreateForm({
  permissions,
  onCreated,
  onError,
}: {
  permissions: RbacPermission[];
  onCreated: () => Promise<void>;
  onError: (message: string) => void;
}) {
  const { t } = useAdminI18n();
  const form = useRbacRoleCreateForm(onCreated);

  return (
    <AdminPanel className='space-y-3'>
      <h2 className='text-base font-semibold text-slate-900'>
        {t('ui.rbac.createTitle')}
      </h2>
      <p className='text-sm text-slate-500'>{t('ui.rbac.createHint')}</p>
      {form.banner !== null && (
        <AdminAlertBanner tone='error' message={form.banner} />
      )}
      <form
        className='space-y-3'
        onSubmit={(e) => {
          e.preventDefault();
          void form.submit().then((message) => {
            if (message !== null) {
              onError(message);
            }
          });
        }}
      >
        <div>
          <AdminLabel htmlFor='rbac-create-name'>
            {t('ui.rbac.displayName')}
          </AdminLabel>
          <AdminInput
            id='rbac-create-name'
            value={form.name}
            disabled={form.busy}
            maxLength={100}
            error={form.nameError}
            onChange={(ev) => {
              form.setName(ev.target.value);
              form.setNameError(undefined);
            }}
            className='mt-1 sm:max-w-md'
          />
          <AdminFieldError message={form.nameError} />
        </div>
        {permissions.length > 0 && (
          <div className='space-y-2'>
            <p className='text-sm font-semibold text-slate-900'>
              {t('ui.rbac.initialPermissions')}
            </p>
            <RbacCreatePermissionPicker
              permissions={permissions}
              selectedIds={form.permissionIds}
              busy={form.busy}
              onToggle={form.togglePermission}
            />
          </div>
        )}
        <AdminButton
          type='submit'
          disabled={form.busy || form.name.trim() === ''}
          className='w-full sm:w-auto'
        >
          {form.busy ? t('ui.common.saving') : t('ui.rbac.createSubmit')}
        </AdminButton>
      </form>
    </AdminPanel>
  );
}
