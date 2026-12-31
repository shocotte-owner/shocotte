import { useAdminI18n } from '@/hooks/useAdminI18n';
import {
  permissionDescription,
  permissionLabel,
} from '@/modules/rbac/rbacPermissionLabel';
import type { RbacPermission } from '@/modules/rbac/types';

/** 権限 1 件のチェックラベル（マトリクス・作成ピッカー共用） */
export function RbacPermissionCheckbox({
  permission,
  inputId,
  checked,
  disabled,
  onToggle,
}: {
  permission: RbacPermission;
  inputId: string;
  checked: boolean;
  disabled: boolean;
  onToggle: (permId: number) => void;
}) {
  const { t } = useAdminI18n();
  const label = permissionLabel(t, permission);
  const description = permissionDescription(t, permission);

  return (
    <label
      htmlFor={inputId}
      title={description !== '' ? description : undefined}
      className={`flex max-w-full items-center gap-2 rounded border px-2 py-1 ${
        disabled
          ? 'cursor-default border-slate-200 bg-slate-100 text-slate-600'
          : 'cursor-pointer border-slate-300 bg-slate-50'
      }`}
    >
      <input
        id={inputId}
        type='checkbox'
        className='shrink-0'
        checked={checked}
        disabled={disabled}
        onChange={() => onToggle(permission.id)}
      />
      <span className='min-w-0 break-words'>{label}</span>
    </label>
  );
}
