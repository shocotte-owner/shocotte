import { useAdminI18n } from '@/hooks/useAdminI18n';
import { getApiErrorState } from '@/hooks/useAdminList';
import { createRbacRole } from '@/modules/rbac/rbacRoleMutations';
import { useState } from 'react';

/** カスタムロール作成フォームの状態と送信 */
export function useRbacRoleCreateForm(onCreated: () => Promise<void>) {
  const { t } = useAdminI18n();
  const [name, setName] = useState('');
  const [permissionIds, setPermissionIds] = useState<number[]>([]);
  const [busy, setBusy] = useState(false);
  const [banner, setBanner] = useState<string | null>(null);
  const [nameError, setNameError] = useState<string | undefined>();

  /** 初期権限の付け外し */
  function togglePermission(permId: number) {
    setPermissionIds((prev) =>
      prev.includes(permId)
        ? prev.filter((id) => id !== permId)
        : [...prev, permId],
    );
  }

  /** 作成を送信する */
  async function submit(): Promise<string | null> {
    if (busy) {
      return null;
    }
    const trimmed = name.trim();
    if (trimmed === '') {
      setNameError(t('ui.rbac.nameRequired'));
      return null;
    }
    setBusy(true);
    setBanner(null);
    setNameError(undefined);
    try {
      await createRbacRole(
        {
          name: trimmed,
          permissionIds,
        },
        t('ui.flash.roleCreated'),
      );
      setName('');
      setPermissionIds([]);
      await onCreated();
      return null;
    } catch (err) {
      const parsed = getApiErrorState(err, t);
      if (parsed.fieldErrors.name) {
        setNameError(parsed.fieldErrors.name);
      }
      setBanner(parsed.banner);
      return parsed.banner;
    } finally {
      setBusy(false);
    }
  }

  return {
    name,
    setName,
    permissionIds,
    togglePermission,
    busy,
    banner,
    nameError,
    setNameError,
    submit,
  };
}
