import { ConfirmDialog } from '@/components/ConfirmDialog';
import { AdminButton } from '@/components/admin/ui';
import { useAdminI18n } from '@/hooks/useAdminI18n';
import { getApiErrorState } from '@/hooks/useAdminList';
import { deleteRbacRole } from '@/modules/rbac/rbacRoleMutations';
import type { RbacRole } from '@/modules/rbac/types';
import { useState } from 'react';

/** カスタムロール削除（割当ありは API 422 を表示） */
export function RbacRoleDeleteControl({
  role,
  disabled,
  onDeleted,
  onError,
}: {
  role: RbacRole;
  disabled?: boolean;
  onDeleted: () => Promise<void>;
  onError: (message: string) => void;
}) {
  const { t } = useAdminI18n();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  /** 確認後に削除する */
  async function confirmDelete() {
    setBusy(true);
    setError(null);
    try {
      await deleteRbacRole(role.id, t('ui.flash.roleDeleted'));
      setOpen(false);
      await onDeleted();
    } catch (e) {
      const parsed = getApiErrorState(e, t);
      const message =
        parsed.fieldErrors.role ?? parsed.banner ?? t('ui.errors.deleteFailed');
      setError(message);
      onError(message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className='space-y-1'>
      <AdminButton
        type='button'
        variant='danger'
        disabled={disabled || busy}
        className='w-full sm:w-auto'
        onClick={() => {
          setError(null);
          setOpen(true);
        }}
      >
        {t('ui.rbac.deleteRole')}
      </AdminButton>
      {error !== null && (
        <p className='text-sm text-red-600' role='alert'>
          {error}
        </p>
      )}
      <ConfirmDialog
        open={open}
        title={t('ui.rbac.deleteConfirmTitle')}
        message={t('ui.rbac.deleteConfirmMessage', { name: role.name })}
        confirmLabel={t('ui.common.delete')}
        cancelLabel={t('ui.common.cancel')}
        busyLabel={t('ui.common.saving')}
        busy={busy}
        onConfirm={() => void confirmDelete()}
        onCancel={() => {
          if (!busy) {
            setOpen(false);
          }
        }}
      />
    </div>
  );
}
