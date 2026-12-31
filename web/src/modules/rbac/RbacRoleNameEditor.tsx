import { AdminButton, AdminInput, AdminLabel } from '@/components/admin/ui';
import { useAdminI18n } from '@/hooks/useAdminI18n';

/** ロール表示名の編集行 */
export function RbacRoleNameEditor({
  roleId,
  name,
  busy,
  dirty,
  onChange,
  onSave,
}: {
  roleId: number;
  name: string;
  busy: boolean;
  dirty: boolean;
  onChange: (value: string) => void;
  onSave: () => void;
}) {
  const { t } = useAdminI18n();
  const inputId = `rbac-role-name-${roleId}`;

  return (
    <div className='space-y-2'>
      <AdminLabel htmlFor={inputId}>{t('ui.rbac.displayName')}</AdminLabel>
      <div className='flex flex-col gap-2 sm:flex-row sm:items-center'>
        <AdminInput
          id={inputId}
          value={name}
          disabled={busy}
          maxLength={100}
          onChange={(e) => onChange(e.target.value)}
          className='sm:max-w-md'
        />
        <AdminButton
          type='button'
          variant='secondary'
          disabled={busy || !dirty || name.trim() === ''}
          className='w-full sm:w-auto'
          onClick={onSave}
        >
          {t('ui.rbac.saveDisplayName')}
        </AdminButton>
      </div>
    </div>
  );
}
